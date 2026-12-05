import crypto from 'node:crypto';
import { isIP } from 'node:net';
import { Router, type Request, type Response } from 'express';
import {
  env,
  isSupabaseAdminConfigured,
} from '../config/env.ts';
import { assertUuid, withRlsContext } from '../db/withRlsContext.ts';
import {
  adminSetUserBanDuration,
  getSupabaseAdminClient,
} from '../lib/supabaseClients.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/requireAuth.ts';
import {
  requireAdminPermission,
  requireRole,
} from '../middleware/requireRole.ts';
import {
  createAdminAccountSchema,
  createInternAccountSchema,
  updateAccountStatusSchema,
  updateAdminPermissionsSchema,
} from '../validators/auth.schemas.ts';

export const adminUsersRouter = Router();

adminUsersRouter.use(requireAuth, requireRole('admin'));

function extractClientIp(req: Request): string | null {
  const forwarded = req.headers['x-forwarded-for'];
  const rawCandidate =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.ip || req.socket.remoteAddress || '';

  const normalized = rawCandidate.startsWith('::ffff:')
    ? rawCandidate.slice('::ffff:'.length)
    : rawCandidate;

  return isIP(normalized) ? normalized : null;
}

function formatValidationError(
  issues: Array<{ path: Array<PropertyKey>; message: string }>
): string {
  const first = issues[0];
  if (!first) return 'Invalid request payload.';
  const field = first.path.length > 0 ? `${first.path.join('.')}: ` : '';
  return `${field}${first.message}`;
}

function computeTrialEndDate(startDate: string, endDate: string): string {
  const startMs = Date.parse(`${startDate}T00:00:00Z`);
  const endMs = Date.parse(`${endDate}T00:00:00Z`);
  const fourteenDaysMs = startMs + 14 * 24 * 60 * 60 * 1000;
  const targetMs = Math.min(endMs, fourteenDaysMs);
  return new Date(targetMs).toISOString().slice(0, 10);
}

function generateInternCode(): string {
  const year = new Date().getUTCFullYear().toString().slice(-2);
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `INT-${year}-${rand}`;
}

function generateAdminCode(): string {
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `ADM-${rand}`;
}

adminUsersRouter.get(
  '/metadata',
  async (req: AuthenticatedRequest, res: Response) => {
    const authUser = req.authUser!;
    try {
      const metadata = await withRlsContext(authUser.userId, async (client) => {
        const [departmentsRes, cohortsRes, supervisorsRes] = await Promise.all([
          client.query<{ id: string; code: string; name: string }>(
            `SELECT id, code, name
             FROM public.departments
             WHERE is_active = TRUE
             ORDER BY name ASC`
          ),
          client.query<{
            id: string;
            batch_code: string;
            cohort_name: string;
            department_id: string | null;
            start_date: string;
            end_date: string;
          }>(
            `SELECT id, batch_code, cohort_name, department_id,
                    start_date::text AS start_date,
                    end_date::text AS end_date
             FROM public.cohorts
             WHERE is_active = TRUE
             ORDER BY start_date DESC`
          ),
          client.query<{
            admin_profile_id: string;
            full_name: string;
            title: string;
          }>(
            `SELECT ap.id AS admin_profile_id, u.full_name, ap.title
             FROM public.admin_profiles ap
             JOIN public.users u ON u.id = ap.user_id
             WHERE u.account_status = 'Active'
             ORDER BY u.full_name ASC`
          ),
        ]);

        return {
          departments: departmentsRes.rows,
          cohorts: cohortsRes.rows.map((row) => ({
            id: row.id,
            batchCode: row.batch_code,
            cohortName: row.cohort_name,
            departmentId: row.department_id,
            startDate: row.start_date,
            endDate: row.end_date,
          })),
          supervisors: supervisorsRes.rows.map((row) => ({
            adminProfileId: row.admin_profile_id,
            fullName: row.full_name,
            title: row.title,
          })),
        };
      });

      res.status(200).json(metadata);
    } catch (err) {
      console.error('[admin/metadata] Query failed:', err);
      res.status(500).json({ error: 'Failed to load directory metadata.' });
    }
  }
);

adminUsersRouter.get(
  '/interns',
  async (req: AuthenticatedRequest, res: Response) => {
    const authUser = req.authUser!;
    try {
      const interns = await withRlsContext(authUser.userId, async (client) => {
        const result = await client.query<{
          id: string;
          user_id: string;
          intern_code: string;
          full_name: string;
          email: string;
          department_name: string;
          batch_code: string;
          supervisor_name: string | null;
          role_title: string;
          work_mode: string;
          start_date: string;
          end_date: string;
          account_status: 'Active' | 'Deactivated';
          internship_status: 'Onboarding' | 'In Trial' | 'Active' | 'Completed';
          trial_status: 'Pending Review' | 'Approved' | 'Not Approved';
          attendance_rate_cached: string;
          overall_score_cached: string;
        }>(
          `SELECT ip.id,
                  ip.user_id,
                  ip.intern_code,
                  u.full_name,
                  u.email,
                  d.name AS department_name,
                  c.batch_code,
                  sup_u.full_name AS supervisor_name,
                  ip.role_title,
                  ip.work_mode,
                  ip.start_date::text AS start_date,
                  ip.end_date::text AS end_date,
                  ip.account_status,
                  ip.internship_status,
                  ip.trial_status,
                  ip.attendance_rate_cached::text AS attendance_rate_cached,
                  ip.overall_score_cached::text AS overall_score_cached
           FROM public.intern_profiles ip
           JOIN public.users u ON u.id = ip.user_id
           JOIN public.departments d ON d.id = ip.department_id
           JOIN public.cohorts c ON c.id = ip.cohort_id
           LEFT JOIN public.admin_profiles sup_ap ON sup_ap.id = ip.supervisor_admin_id
           LEFT JOIN public.users sup_u ON sup_u.id = sup_ap.user_id
           ORDER BY ip.created_at DESC`
        );

        return result.rows.map((row) => ({
          id: row.id,
          userId: row.user_id,
          internCode: row.intern_code,
          name: row.full_name,
          email: row.email,
          department: row.department_name,
          batch: row.batch_code,
          supervisor: row.supervisor_name ?? 'Program Operations Lead',
          roleTitle: row.role_title,
          workMode: row.work_mode,
          startDate: row.start_date,
          endDate: row.end_date,
          accountStatus: row.account_status,
          internshipStatus: row.internship_status === 'Onboarding' ? 'In Trial' : row.internship_status,
          trialStatus: row.trial_status,
          attendanceRate: Number(row.attendance_rate_cached),
          overallScore: Number(row.overall_score_cached),
        }));
      });

      res.status(200).json({ interns });
    } catch (err) {
      console.error('[admin/interns GET] Query failed:', err);
      res.status(500).json({ error: 'Failed to load intern accounts.' });
    }
  }
);

adminUsersRouter.post(
  '/interns',
  async (req: AuthenticatedRequest, res: Response) => {
    if (!isSupabaseAdminConfigured()) {
      res.status(503).json({
        error:
          'Admin authentication service is not configured on the server.',
      });
      return;
    }

    const authUser = req.authUser!;
    const parsed = createInternAccountSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatValidationError(parsed.error.issues) });
      return;
    }

    const input = parsed.data;
    if (input.endDate < input.startDate) {
      res.status(400).json({
        error: 'End date must be on or after the start date.',
      });
      return;
    }

    if (!input.sendInviteEmail && !input.temporaryPassword) {
      res.status(400).json({
        error:
          'Provide a temporaryPassword when sendInviteEmail is disabled.',
      });
      return;
    }

    const email = input.email.trim().toLowerCase();
    const fullName = input.fullName.trim();
    const internCode = (input.internCode?.trim() || generateInternCode()).toUpperCase();
    const ipAddress = extractClientIp(req);
    const supabaseAdmin = getSupabaseAdminClient();

    let createdAuthUserId: string | null = null;

    try {
      if (input.temporaryPassword) {
        const { data: authCreated, error: authErr } =
          await supabaseAdmin.auth.admin.createUser({
            email,
            password: input.temporaryPassword,
            email_confirm: true,
            user_metadata: {
              full_name: fullName,
              role: 'intern',
            },
          });

        if (authErr || !authCreated?.user?.id) {
          res.status(409).json({
            error:
              authErr?.message || 'Unable to create Supabase Auth intern user.',
          });
          return;
        }
        createdAuthUserId = authCreated.user.id;
      } else {
        const redirectTo = env.allowedOrigins[0];
        const { data: invited, error: inviteErr } =
          await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
            data: {
              full_name: fullName,
              role: 'intern',
            },
            ...(redirectTo ? { redirectTo } : {}),
          });

        if (inviteErr || !invited?.user?.id) {
          res.status(409).json({
            error:
              inviteErr?.message ||
              'Unable to invite Supabase Auth intern user.',
          });
          return;
        }
        createdAuthUserId = invited.user.id;
      }

      const createdRecord = await withRlsContext(
        authUser.userId,
        async (client) => {
          const deptCheck = await client.query<{ name: string }>(
            `SELECT name FROM public.departments WHERE id = $1::uuid AND is_active = TRUE LIMIT 1`,
            [input.departmentId]
          );
          if (!deptCheck.rows[0]) {
            throw new Error('Selected department was not found or is inactive.');
          }

          const cohortCheck = await client.query<{ batch_code: string }>(
            `SELECT batch_code FROM public.cohorts WHERE id = $1::uuid AND is_active = TRUE LIMIT 1`,
            [input.cohortId]
          );
          if (!cohortCheck.rows[0]) {
            throw new Error('Selected cohort was not found or is inactive.');
          }

          let supervisorName = authUser.fullName;
          if (input.supervisorAdminId) {
            const supCheck = await client.query<{ full_name: string }>(
              `SELECT u.full_name
               FROM public.admin_profiles ap
               JOIN public.users u ON u.id = ap.user_id
               WHERE ap.id = $1::uuid AND u.account_status = 'Active'
               LIMIT 1`,
              [input.supervisorAdminId]
            );
            if (!supCheck.rows[0]) {
              throw new Error('Selected supervisor admin was not found.');
            }
            supervisorName = supCheck.rows[0].full_name;
          }

          const userInsert = await client.query<{ id: string }>(
            `INSERT INTO public.users (
               auth_user_id, email, password_hash, role, full_name, account_status
             ) VALUES ($1::uuid, $2::text, NULL, 'intern', $3::text, 'Active')
             RETURNING id`,
            [createdAuthUserId, email, fullName]
          );
          const userId = userInsert.rows[0].id;

          const profileInsert = await client.query<{ id: string }>(
            `INSERT INTO public.intern_profiles (
               user_id, role, intern_code, department_id, cohort_id, supervisor_admin_id,
               role_title, work_mode, start_date, end_date, internship_status, trial_status, account_status
             ) VALUES (
               $1::uuid, 'intern', $2::text, $3::uuid, $4::uuid, $5::uuid,
               $6::text, $7::text, $8::date, $9::date, 'In Trial', 'Pending Review', 'Active'
             )
             RETURNING id`,
            [
              userId,
              internCode,
              input.departmentId,
              input.cohortId,
              input.supervisorAdminId ?? null,
              input.roleTitle.trim(),
              input.workMode,
              input.startDate,
              input.endDate,
            ]
          );
          const internProfileId = profileInsert.rows[0].id;

          const trialEndDate = computeTrialEndDate(input.startDate, input.endDate);
          await client.query(
            `INSERT INTO public.trial_evaluations (
               intern_id, supervisor_admin_id, trial_start_date, trial_end_date, evaluation_status
             ) VALUES ($1::uuid, $2::uuid, $3::date, $4::date, 'Awaiting Decision')`,
            [
              internProfileId,
              input.supervisorAdminId ?? null,
              input.startDate,
              trialEndDate,
            ]
          );

          await client.query(
            `INSERT INTO public.audit_logs (
               action, actor_user_id, actor_label, entity_type, entity_id,
               related_record, description, previous_value, updated_value, ip_address
             ) VALUES (
               'CREATE_INTERN_ACCOUNT', $1::uuid, $2::text, 'intern_profile', $3::uuid,
               $4::text, $5::text, NULL, 'account_status=Active', $6::inet
             )`,
            [
              authUser.userId,
              authUser.fullName,
              internProfileId,
              `${fullName} (${email})`,
              `Provisioned intern ${internCode} in ${deptCheck.rows[0].name} (${cohortCheck.rows[0].batch_code}).`,
              ipAddress,
            ]
          );

          return {
            id: internProfileId,
            userId,
            internCode,
            name: fullName,
            email,
            department: deptCheck.rows[0].name,
            batch: cohortCheck.rows[0].batch_code,
            supervisor: supervisorName,
            roleTitle: input.roleTitle.trim(),
            workMode: input.workMode,
            startDate: input.startDate,
            endDate: input.endDate,
            accountStatus: 'Active' as const,
            internshipStatus: 'In Trial' as const,
            trialStatus: 'Pending Review' as const,
            attendanceRate: 0,
            overallScore: 0,
          };
        }
      );

      res.status(201).json({ intern: createdRecord });
    } catch (err) {
      if (createdAuthUserId) {
        await supabaseAdmin.auth.admin
          .deleteUser(createdAuthUserId)
          .catch(() => undefined);
      }
      const message =
        err instanceof Error ? err.message : 'Failed to provision intern account.';
      const status =
        message.includes('duplicate') || message.includes('unique') ? 409 : 400;
      res.status(status).json({ error: message });
    }
  }
);

adminUsersRouter.patch(
  '/interns/:id/status',
  async (req: AuthenticatedRequest, res: Response) => {
    if (!isSupabaseAdminConfigured()) {
      res.status(503).json({
        error:
          'Admin authentication service is not configured on the server.',
      });
      return;
    }

    let internProfileId: string;
    try {
      internProfileId = assertUuid(String(req.params.id), 'internId');
    } catch {
      res.status(400).json({ error: 'Invalid intern identifier format.' });
      return;
    }

    const parsed = updateAccountStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatValidationError(parsed.error.issues) });
      return;
    }

    const authUser = req.authUser!;
    const nextStatus = parsed.data.accountStatus;
    const ipAddress = extractClientIp(req);

    try {
      const updated = await withRlsContext(authUser.userId, async (client) => {
        const lookup = await client.query<{
          intern_id: string;
          user_id: string;
          auth_user_id: string | null;
          email: string;
          full_name: string;
          account_status: 'Active' | 'Deactivated';
        }>(
          `SELECT ip.id AS intern_id, u.id AS user_id, u.auth_user_id,
                  u.email, u.full_name, u.account_status
           FROM public.intern_profiles ip
           JOIN public.users u ON u.id = ip.user_id
           WHERE ip.id = $1::uuid
           LIMIT 1`,
          [internProfileId]
        );

        const target = lookup.rows[0];
        if (!target) {
          return null;
        }

        if (target.auth_user_id) {
          await adminSetUserBanDuration(
            target.auth_user_id,
            nextStatus === 'Deactivated' ? '876000h' : 'none'
          );
        }

        try {
          await client.query(
            `UPDATE public.users
             SET account_status = $1::text
             WHERE id = $2::uuid AND role = 'intern'`,
            [nextStatus, target.user_id]
          );

          await client.query(
            `INSERT INTO public.audit_logs (
               action, actor_user_id, actor_label, entity_type, entity_id,
               related_record, description, previous_value, updated_value, ip_address
             ) VALUES (
               $1::text, $2::uuid, $3::text, 'intern_profile', $4::uuid,
               $5::text, $6::text, $7::text, $8::text, $9::inet
             )`,
            [
              nextStatus === 'Deactivated'
                ? 'DEACTIVATE_INTERN_ACCOUNT'
                : 'ACTIVATE_INTERN_ACCOUNT',
              authUser.userId,
              authUser.fullName,
              target.intern_id,
              `${target.full_name} (${target.email})`,
              `Updated intern account status from ${target.account_status} to ${nextStatus}.`,
              `account_status=${target.account_status}`,
              `account_status=${nextStatus}`,
              ipAddress,
            ]
          );
        } catch (dbErr) {
          // Revert Supabase Auth ban status if PostgreSQL transaction fails
          if (target.auth_user_id) {
            await adminSetUserBanDuration(
              target.auth_user_id,
              target.account_status === 'Deactivated' ? '876000h' : 'none'
            ).catch(() => undefined);
          }
          throw dbErr;
        }

        return {
          id: target.intern_id,
          userId: target.user_id,
          accountStatus: nextStatus,
        };
      });

      if (!updated) {
        res.status(404).json({ error: 'Intern account not found.' });
        return;
      }

      res.status(200).json({ intern: updated });
    } catch (err) {
      console.error('[admin/interns/:id/status] Failed:', err);
      res.status(500).json({ error: 'Failed to update intern account status.' });
    }
  }
);

adminUsersRouter.get(
  '/admins',
  async (req: AuthenticatedRequest, res: Response) => {
    const authUser = req.authUser!;
    try {
      const admins = await withRlsContext(authUser.userId, async (client) => {
        const result = await client.query<{
          id: string;
          user_id: string;
          admin_code: string | null;
          full_name: string;
          email: string;
          title: string;
          department_id: string | null;
          can_approve_trials: boolean;
          can_issue_documents: boolean;
          can_manage_admins: boolean;
          account_status: 'Active' | 'Deactivated';
          last_login_at: string | null;
        }>(
          `SELECT ap.id,
                  ap.user_id,
                  ap.admin_code,
                  u.full_name,
                  u.email,
                  ap.title,
                  ap.department_id,
                  ap.can_approve_trials,
                  ap.can_issue_documents,
                  ap.can_manage_admins,
                  u.account_status,
                  u.last_login_at::text AS last_login_at
           FROM public.admin_profiles ap
           JOIN public.users u ON u.id = ap.user_id
           ORDER BY ap.created_at ASC`
        );

        return result.rows.map((row) => ({
          id: row.id,
          userId: row.user_id,
          adminCode: row.admin_code,
          fullName: row.full_name,
          email: row.email,
          title: row.title,
          departmentId: row.department_id,
          canApproveTrials: row.can_approve_trials,
          canIssueDocuments: row.can_issue_documents,
          canManageAdmins: row.can_manage_admins,
          accountStatus: row.account_status,
          lastLoginAt: row.last_login_at,
        }));
      });

      res.status(200).json({ admins });
    } catch (err) {
      console.error('[admin/admins GET] Failed:', err);
      res.status(500).json({ error: 'Failed to load admin accounts.' });
    }
  }
);

adminUsersRouter.post(
  '/admins',
  requireAdminPermission('canManageAdmins'),
  async (req: AuthenticatedRequest, res: Response) => {
    if (!isSupabaseAdminConfigured()) {
      res.status(503).json({
        error:
          'Admin authentication service is not configured on the server.',
      });
      return;
    }

    const authUser = req.authUser!;
    const parsed = createAdminAccountSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatValidationError(parsed.error.issues) });
      return;
    }

    const input = parsed.data;
    if (!input.sendInviteEmail && !input.temporaryPassword) {
      res.status(400).json({
        error:
          'Provide a temporaryPassword when sendInviteEmail is disabled.',
      });
      return;
    }

    const email = input.email.trim().toLowerCase();
    const fullName = input.fullName.trim();
    const adminCode = (input.adminCode?.trim() || generateAdminCode()).toUpperCase();
    const ipAddress = extractClientIp(req);
    const supabaseAdmin = getSupabaseAdminClient();

    let createdAuthUserId: string | null = null;

    try {
      if (input.temporaryPassword) {
        const { data: authCreated, error: authErr } =
          await supabaseAdmin.auth.admin.createUser({
            email,
            password: input.temporaryPassword,
            email_confirm: true,
            user_metadata: {
              full_name: fullName,
              role: 'admin',
            },
          });

        if (authErr || !authCreated?.user?.id) {
          res.status(409).json({
            error:
              authErr?.message || 'Unable to create Supabase Auth admin user.',
          });
          return;
        }
        createdAuthUserId = authCreated.user.id;
      } else {
        const redirectTo = env.allowedOrigins[0];
        const { data: invited, error: inviteErr } =
          await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
            data: {
              full_name: fullName,
              role: 'admin',
            },
            ...(redirectTo ? { redirectTo } : {}),
          });

        if (inviteErr || !invited?.user?.id) {
          res.status(409).json({
            error:
              inviteErr?.message || 'Unable to invite Supabase Auth admin user.',
          });
          return;
        }
        createdAuthUserId = invited.user.id;
      }

      const createdAdmin = await withRlsContext(
        authUser.userId,
        async (client) => {
          const userInsert = await client.query<{ id: string }>(
            `INSERT INTO public.users (
               auth_user_id, email, password_hash, role, full_name, account_status
             ) VALUES ($1::uuid, $2::text, NULL, 'admin', $3::text, 'Active')
             RETURNING id`,
            [createdAuthUserId, email, fullName]
          );
          const userId = userInsert.rows[0].id;

          const profileInsert = await client.query<{ id: string }>(
            `INSERT INTO public.admin_profiles (
               user_id, role, admin_code, title, department_id,
               can_approve_trials, can_issue_documents, can_manage_admins
             ) VALUES (
               $1::uuid, 'admin', $2::text, $3::text, $4::uuid,
               $5::boolean, $6::boolean, $7::boolean
             )
             RETURNING id`,
            [
              userId,
              adminCode,
              input.title.trim(),
              input.departmentId ?? null,
              input.canApproveTrials,
              input.canIssueDocuments,
              input.canManageAdmins,
            ]
          );
          const adminProfileId = profileInsert.rows[0].id;

          await client.query(
            `INSERT INTO public.audit_logs (
               action, actor_user_id, actor_label, entity_type, entity_id,
               related_record, description, previous_value, updated_value, ip_address
             ) VALUES (
               'CREATE_ADMIN_ACCOUNT', $1::uuid, $2::text, 'admin_profile', $3::uuid,
               $4::text, $5::text, NULL, $6::text, $7::inet
             )`,
            [
              authUser.userId,
              authUser.fullName,
              adminProfileId,
              `${fullName} (${email})`,
              `Provisioned admin ${adminCode} (${input.title.trim()}).`,
              `can_manage_admins=${input.canManageAdmins}`,
              ipAddress,
            ]
          );

          return {
            id: adminProfileId,
            userId,
            adminCode,
            fullName,
            email,
            title: input.title.trim(),
            departmentId: input.departmentId ?? null,
            canApproveTrials: input.canApproveTrials,
            canIssueDocuments: input.canIssueDocuments,
            canManageAdmins: input.canManageAdmins,
            accountStatus: 'Active' as const,
          };
        }
      );

      res.status(201).json({ admin: createdAdmin });
    } catch (err) {
      if (createdAuthUserId) {
        await supabaseAdmin.auth.admin
          .deleteUser(createdAuthUserId)
          .catch(() => undefined);
      }
      const message =
        err instanceof Error ? err.message : 'Failed to create admin account.';
      const status =
        message.includes('duplicate') || message.includes('unique') ? 409 : 400;
      res.status(status).json({ error: message });
    }
  }
);

adminUsersRouter.patch(
  '/admins/:id',
  requireAdminPermission('canManageAdmins'),
  async (req: AuthenticatedRequest, res: Response) => {
    let adminProfileId: string;
    try {
      adminProfileId = assertUuid(String(req.params.id), 'adminProfileId');
    } catch {
      res.status(400).json({ error: 'Invalid admin identifier format.' });
      return;
    }

    const parsed = updateAdminPermissionsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatValidationError(parsed.error.issues) });
      return;
    }

    const authUser = req.authUser!;
    const input = parsed.data;
    const ipAddress = extractClientIp(req);

    if (
      Object.keys(input).length === 0
    ) {
      res.status(400).json({ error: 'No admin updates provided.' });
      return;
    }

    try {
      const updatedAdmin = await withRlsContext(
        authUser.userId,
        async (client) => {
          const lookup = await client.query<{
            admin_profile_id: string;
            user_id: string;
            auth_user_id: string | null;
            email: string;
            full_name: string;
            title: string;
            can_approve_trials: boolean;
            can_issue_documents: boolean;
            can_manage_admins: boolean;
            account_status: 'Active' | 'Deactivated';
          }>(
            `SELECT ap.id AS admin_profile_id, u.id AS user_id, u.auth_user_id,
                    u.email, u.full_name, ap.title, ap.can_approve_trials,
                    ap.can_issue_documents, ap.can_manage_admins, u.account_status
             FROM public.admin_profiles ap
             JOIN public.users u ON u.id = ap.user_id
             WHERE ap.id = $1::uuid
             LIMIT 1`,
            [adminProfileId]
          );

          const target = lookup.rows[0];
          if (!target) {
            return null;
          }

          if (
            target.user_id === authUser.userId &&
            input.accountStatus === 'Deactivated'
          ) {
            throw new Error('You cannot deactivate your own active admin account.');
          }

          if (
            target.user_id === authUser.userId &&
            input.canManageAdmins === false
          ) {
            throw new Error(
              'You cannot revoke your own admin-management permission.'
            );
          }

          const nextManageAdmins =
            input.canManageAdmins ?? target.can_manage_admins;
          const nextAccountStatus =
            input.accountStatus ?? target.account_status;

          if (
            target.can_manage_admins &&
            (!nextManageAdmins || nextAccountStatus === 'Deactivated')
          ) {
            const otherSuperAdmins = await client.query<{ count: string }>(
              `SELECT COUNT(*)::text AS count
               FROM public.admin_profiles ap
               JOIN public.users u ON u.id = ap.user_id
               WHERE ap.can_manage_admins = TRUE
                 AND u.account_status = 'Active'
                 AND ap.id <> $1::uuid`,
              [target.admin_profile_id]
            );
            if (Number(otherSuperAdmins.rows[0]?.count ?? 0) === 0) {
              throw new Error(
                'At least one active admin with admin-management permission must remain.'
              );
            }
          }

          if (
            input.accountStatus &&
            input.accountStatus !== target.account_status
          ) {
            if (!isSupabaseAdminConfigured()) {
              throw new Error(
                'Admin authentication service is not configured on the server.'
              );
            }
            if (target.auth_user_id) {
              await adminSetUserBanDuration(
                target.auth_user_id,
                input.accountStatus === 'Deactivated' ? '876000h' : 'none'
              );
            }
          }

          const nextTitle = input.title?.trim() ?? target.title;
          const nextCanApproveTrials =
            input.canApproveTrials ?? target.can_approve_trials;
          const nextCanIssueDocuments =
            input.canIssueDocuments ?? target.can_issue_documents;

          try {
            if (input.accountStatus && input.accountStatus !== target.account_status) {
              await client.query(
                `UPDATE public.users
                 SET account_status = $1::text
                 WHERE id = $2::uuid AND role = 'admin'`,
                [nextAccountStatus, target.user_id]
              );
            }

            await client.query(
              `UPDATE public.admin_profiles
               SET title = $1::text,
                   can_approve_trials = $2::boolean,
                   can_issue_documents = $3::boolean,
                   can_manage_admins = $4::boolean
               WHERE id = $5::uuid`,
              [
                nextTitle,
                nextCanApproveTrials,
                nextCanIssueDocuments,
                nextManageAdmins,
                target.admin_profile_id,
              ]
            );

            await client.query(
              `INSERT INTO public.audit_logs (
                 action, actor_user_id, actor_label, entity_type, entity_id,
                 related_record, description, previous_value, updated_value, ip_address
               ) VALUES (
                 'UPDATE_ADMIN_ACCOUNT', $1::uuid, $2::text, 'admin_profile', $3::uuid,
                 $4::text, $5::text, $6::text, $7::text, $8::inet
               )`,
              [
                authUser.userId,
                authUser.fullName,
                target.admin_profile_id,
                `${target.full_name} (${target.email})`,
                'Updated admin governance permissions or account status.',
                `status=${target.account_status},manage_admins=${target.can_manage_admins}`,
                `status=${nextAccountStatus},manage_admins=${nextManageAdmins}`,
                ipAddress,
              ]
            );
          } catch (dbErr) {
            if (
              input.accountStatus &&
              input.accountStatus !== target.account_status &&
              target.auth_user_id
            ) {
              await adminSetUserBanDuration(
                target.auth_user_id,
                target.account_status === 'Deactivated' ? '876000h' : 'none'
              ).catch(() => undefined);
            }
            throw dbErr;
          }

          return {
            id: target.admin_profile_id,
            userId: target.user_id,
            fullName: target.full_name,
            email: target.email,
            title: nextTitle,
            canApproveTrials: nextCanApproveTrials,
            canIssueDocuments: nextCanIssueDocuments,
            canManageAdmins: nextManageAdmins,
            accountStatus: nextAccountStatus,
          };
        }
      );

      if (!updatedAdmin) {
        res.status(404).json({ error: 'Admin account not found.' });
        return;
      }

      res.status(200).json({ admin: updatedAdmin });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to update admin account.';
      const status =
        message.includes('cannot') || message.includes('At least one')
          ? 400
          : 500;
      res.status(status).json({ error: message });
    }
  }
);
