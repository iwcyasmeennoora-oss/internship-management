import crypto from 'node:crypto';
import type { PoolClient } from 'pg';
import { env, isBootstrapSecretConfigured } from '../config/env.ts';
import { withPgClient } from './pool.ts';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface ResolvedAuthIdentity {
  userId: string;
  role: 'intern' | 'admin';
  accountStatus: 'Active' | 'Deactivated';
}

export interface AuthenticatedAdminProfile {
  adminProfileId: string;
  adminCode: string | null;
  title: string;
  departmentId: string | null;
  canApproveTrials: boolean;
  canIssueDocuments: boolean;
  canManageAdmins: boolean;
}

export interface AuthenticatedInternProfile {
  internProfileId: string;
  internCode: string;
  departmentId: string;
  cohortId: string;
  supervisorAdminId: string | null;
  roleTitle: string;
  internshipStatus: string;
  trialStatus: string;
  accountStatus: 'Active' | 'Deactivated';
}

export interface AuthenticatedUserContext extends ResolvedAuthIdentity {
  authUserId: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  adminProfile: AuthenticatedAdminProfile | null;
  internProfile: AuthenticatedInternProfile | null;
}

export function assertUuid(value: string, label = 'UUID'): string {
  if (!UUID_REGEX.test(value)) {
    throw new Error(`Invalid ${label} format.`);
  }
  return value;
}

/**
 * Executes a transaction as the `vireleo_app` NOBYPASSRLS role WITHOUT setting
 * `app.current_user_id`. Only intended for invoking narrowly scoped
 * SECURITY DEFINER Phase 2A helpers (`vireleo_resolve_auth_identity`,
 * `vireleo_link_preprovisioned_user`, `vireleo_append_auth_audit_log`,
 * `vireleo_bootstrap_allowed`).
 */
export async function withSystemRlsTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  return withPgClient(async (client) => {
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE vireleo_app');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    }
  });
}

/**
 * Executes queries inside an explicit transaction using the `vireleo_app`
 * runtime role with `app.current_user_id` bound to the verified `public.users.id`.
 * PostgreSQL Row Level Security is strictly enforced on every statement.
 */
export async function withRlsContext<T>(
  userId: string,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const validatedUserId = assertUuid(userId, 'userId');

  return withPgClient(async (client) => {
    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE vireleo_app');
      await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [
        validatedUserId,
      ]);
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    }
  });
}

interface RawIdentityRow {
  user_id: string;
  role: 'intern' | 'admin';
  account_status: 'Active' | 'Deactivated';
}

function mapIdentityRow(row: RawIdentityRow): ResolvedAuthIdentity {
  return {
    userId: row.user_id,
    role: row.role,
    accountStatus: row.account_status,
  };
}

/**
 * Resolves a verified Supabase Auth user ID to ONLY `{ userId, role, accountStatus }`
 * via the scoped SECURITY DEFINER helper `public.vireleo_resolve_auth_identity`.
 */
export async function resolveAuthIdentityByAuthUserId(
  authUserId: string
): Promise<ResolvedAuthIdentity | null> {
  const validAuthId = assertUuid(authUserId, 'authUserId');

  return withSystemRlsTransaction(async (client) => {
    const res = await client.query<RawIdentityRow>(
      `SELECT user_id, role, account_status
       FROM public.vireleo_resolve_auth_identity($1::uuid)`,
      [validAuthId]
    );
    return res.rows[0] ? mapIdentityRow(res.rows[0]) : null;
  });
}

/**
 * Safely links a pre-provisioned, Active, unlinked `public.users` row matching
 * a Supabase-verified email (`email_confirmed_at` present). Refuses to call
 * linking when the email has not been confirmed.
 */
export async function linkPreprovisionedUserByVerifiedEmail(params: {
  authUserId: string;
  email: string;
  emailConfirmedAt: string | null | undefined;
}): Promise<ResolvedAuthIdentity | null> {
  const validAuthId = assertUuid(params.authUserId, 'authUserId');
  const trimmedEmail = params.email.trim();
  const isEmailVerified = Boolean(
    params.emailConfirmedAt && String(params.emailConfirmedAt).trim()
  );

  if (!isEmailVerified || !trimmedEmail) {
    return null;
  }

  return withSystemRlsTransaction(async (client) => {
    const res = await client.query<RawIdentityRow>(
      `SELECT user_id, role, account_status
       FROM public.vireleo_link_preprovisioned_user($1::uuid, $2::text, $3::boolean)`,
      [validAuthId, trimmedEmail, true]
    );
    return res.rows[0] ? mapIdentityRow(res.rows[0]) : null;
  });
}

/**
 * Hydrates the user's `public.users` attributes and role-specific profile
 * strictly inside an RLS-enforced transaction (`app.current_user_id` set).
 */
export async function loadAuthenticatedUserContext(
  identity: ResolvedAuthIdentity
): Promise<AuthenticatedUserContext | null> {
  if (identity.accountStatus !== 'Active') {
    return null;
  }

  return withRlsContext(identity.userId, async (client) => {
    const userRes = await client.query<{
      id: string;
      auth_user_id: string | null;
      email: string;
      full_name: string;
      avatar_url: string | null;
      role: 'intern' | 'admin';
      account_status: 'Active' | 'Deactivated';
    }>(
      `SELECT id, auth_user_id, email, full_name, avatar_url, role, account_status
       FROM public.users
       WHERE id = $1::uuid
       LIMIT 1`,
      [identity.userId]
    );

    const userRow = userRes.rows[0];
    if (!userRow || userRow.account_status !== 'Active' || !userRow.auth_user_id) {
      return null;
    }

    if (userRow.role === 'admin') {
      const adminRes = await client.query<{
        id: string;
        admin_code: string | null;
        title: string;
        department_id: string | null;
        can_approve_trials: boolean;
        can_issue_documents: boolean;
        can_manage_admins: boolean;
      }>(
        `SELECT id, admin_code, title, department_id,
                can_approve_trials, can_issue_documents, can_manage_admins
         FROM public.admin_profiles
         WHERE user_id = $1::uuid
         LIMIT 1`,
        [identity.userId]
      );

      const ap = adminRes.rows[0];
      if (!ap) return null;

      return {
        userId: userRow.id,
        authUserId: userRow.auth_user_id,
        email: userRow.email,
        fullName: userRow.full_name,
        avatarUrl: userRow.avatar_url,
        role: userRow.role,
        accountStatus: userRow.account_status,
        adminProfile: {
          adminProfileId: ap.id,
          adminCode: ap.admin_code,
          title: ap.title,
          departmentId: ap.department_id,
          canApproveTrials: ap.can_approve_trials,
          canIssueDocuments: ap.can_issue_documents,
          canManageAdmins: ap.can_manage_admins,
        },
        internProfile: null,
      };
    }

    const internRes = await client.query<{
      id: string;
      intern_code: string;
      department_id: string;
      cohort_id: string;
      supervisor_admin_id: string | null;
      role_title: string;
      internship_status: string;
      trial_status: string;
      account_status: 'Active' | 'Deactivated';
    }>(
      `SELECT id, intern_code, department_id, cohort_id, supervisor_admin_id,
              role_title, internship_status, trial_status, account_status
       FROM public.intern_profiles
       WHERE user_id = $1::uuid
       LIMIT 1`,
      [identity.userId]
    );

    const ip = internRes.rows[0];
    if (!ip || ip.account_status !== 'Active') {
      return null;
    }

    return {
      userId: userRow.id,
      authUserId: userRow.auth_user_id,
      email: userRow.email,
      fullName: userRow.full_name,
      avatarUrl: userRow.avatar_url,
      role: userRow.role,
      accountStatus: userRow.account_status,
      adminProfile: null,
      internProfile: {
        internProfileId: ip.id,
        internCode: ip.intern_code,
        departmentId: ip.department_id,
        cohortId: ip.cohort_id,
        supervisorAdminId: ip.supervisor_admin_id,
        roleTitle: ip.role_title,
        internshipStatus: ip.internship_status,
        trialStatus: ip.trial_status,
        accountStatus: ip.account_status,
      },
    };
  });
}

/**
 * Updates `last_login_at` strictly inside the authenticated user's RLS context.
 */
export async function recordUserLoginTimestamp(userId: string): Promise<void> {
  const validUserId = assertUuid(userId, 'userId');
  await withRlsContext(validUserId, async (client) => {
    await client.query(`SELECT public.vireleo_record_user_login($1::uuid)`, [
      validUserId,
    ]);
  });
}

export function verifyBootstrapAdminSecret(providedSecret: string): boolean {
  if (!isBootstrapSecretConfigured()) {
    return false;
  }
  const expectedBuf = Buffer.from(env.bootstrapAdminSecret, 'utf8');
  const providedBuf = Buffer.from(providedSecret.trim(), 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export async function isInitialBootstrapAllowed(): Promise<boolean> {
  return withSystemRlsTransaction(async (client) => {
    const res = await client.query<{ allowed: boolean }>(
      `SELECT public.vireleo_bootstrap_allowed() AS allowed`
    );
    return Boolean(res.rows[0]?.allowed);
  });
}

export type AuthAuditAction =
  | 'AUTH_LOGIN'
  | 'AUTH_LOGIN_BLOCKED'
  | 'AUTH_LINK_PREPROVISIONED_USER'
  | 'AUTH_LOGOUT'
  | 'AUTH_PASSWORD_CHANGED';

export async function appendAuthAuditLog(params: {
  action: AuthAuditAction;
  actorUserId: string | null;
  actorLabel: string;
  entityId: string | null;
  relatedRecord: string;
  description: string;
  previousValue?: string | null;
  updatedValue?: string | null;
  ipAddress?: string | null;
}): Promise<string> {
  if (params.actorUserId) assertUuid(params.actorUserId, 'actorUserId');
  if (params.entityId) assertUuid(params.entityId, 'entityId');

  const queryParams = [
    params.action,
    params.actorUserId,
    params.actorLabel,
    params.entityId,
    params.relatedRecord,
    params.description,
    params.previousValue ?? null,
    params.updatedValue ?? null,
    params.ipAddress ?? null,
  ];

  const runInsert = async (client: PoolClient) => {
    const res = await client.query<{ id: string }>(
      `SELECT public.vireleo_append_auth_audit_log(
         $1::text,
         $2::uuid,
         $3::text,
         $4::uuid,
         $5::text,
         $6::text,
         $7::text,
         $8::text,
         $9::inet
       ) AS id`,
      queryParams
    );
    return res.rows[0].id;
  };

  if (params.actorUserId) {
    return withRlsContext(params.actorUserId, runInsert);
  }
  return withSystemRlsTransaction(runInsert);
}
