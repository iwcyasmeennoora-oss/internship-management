import { Pool } from 'pg';
import { env } from '../config/env.ts';
import { verifyBootstrapAdminSecret } from '../db/withRlsContext.ts';
import { getSupabaseAdminClient } from '../lib/supabaseClients.ts';
import { bootstrapAdminSchema } from '../validators/auth.schemas.ts';

/**
 * Isolated, one-time administrative CLI script for provisioning the initial
 * Super Admin (`can_manage_admins = TRUE`).
 *
 * Security design:
 *  - Never imported by Express (`server.ts`) or exposed as a public HTTP route.
 *  - Requires `ADMIN_BOOTSTRAP_DATABASE_URL` (schema owner connection used
 *    strictly for this one-time run, never stored in runtime `DATABASE_URL`).
 *  - Validates `BOOTSTRAP_ADMIN_SECRET` (>= 32 chars) in timing-safe fashion
 *    against `PROVIDED_BOOTSTRAP_SECRET`.
 *  - Serializes and permanently locks via `system_bootstrap_state` inside
 *    `public.vireleo_bootstrap_initial_admin(...)`.
 */
async function run(): Promise<void> {
  const providedSecret = process.env.PROVIDED_BOOTSTRAP_SECRET ?? '';
  if (!verifyBootstrapAdminSecret(providedSecret)) {
    throw new Error(
      'Invalid or missing BOOTSTRAP_ADMIN_SECRET / PROVIDED_BOOTSTRAP_SECRET (must be >= 32 characters and match).'
    );
  }

  const bootstrapDbUrl = (process.env.ADMIN_BOOTSTRAP_DATABASE_URL ?? '').trim();
  if (!bootstrapDbUrl) {
    throw new Error(
      'ADMIN_BOOTSTRAP_DATABASE_URL is required for one-time bootstrap (do not use owner credentials in runtime DATABASE_URL).'
    );
  }

  const parsedInput = bootstrapAdminSchema.safeParse({
    email: process.env.BOOTSTRAP_ADMIN_EMAIL ?? '',
    password: process.env.BOOTSTRAP_ADMIN_PASSWORD ?? '',
    fullName: process.env.BOOTSTRAP_ADMIN_NAME ?? '',
    title: process.env.BOOTSTRAP_ADMIN_TITLE || undefined,
    adminCode: process.env.BOOTSTRAP_ADMIN_CODE || undefined,
  });

  if (!parsedInput.success) {
    const details = parsedInput.error.issues
      .map((i) => `${i.path.join('.') || 'input'}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid bootstrap admin parameters: ${details}`);
  }

  const input = parsedInput.data;
  const pool = new Pool({
    connectionString: bootstrapDbUrl,
    ssl: env.databaseSsl ? { rejectUnauthorized: false } : false,
    max: 2,
    connectionTimeoutMillis: 10_000,
    statement_timeout: 15_000,
  });

  const supabaseAdmin = getSupabaseAdminClient();
  let createdAuthUserId: string | null = null;

  try {
    const precheck = await pool.query<{ allowed: boolean }>(
      `SELECT public.vireleo_bootstrap_allowed() AS allowed`
    );
    if (!precheck.rows[0]?.allowed) {
      throw new Error(
        'Initial Super Admin bootstrap has already been completed and is permanently closed.'
      );
    }

    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email: input.email,
        password: input.password,
        email_confirm: true,
        user_metadata: { full_name: input.fullName },
      });

    if (authError || !authData.user?.id) {
      throw new Error(
        `Failed to create Supabase Auth user: ${authError?.message ?? 'unknown error'}`
      );
    }

    createdAuthUserId = authData.user.id;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const res = await client.query<{
        user_id: string;
        admin_profile_id: string;
        email: string;
        role: string;
      }>(
        `SELECT user_id, admin_profile_id, email, role
         FROM public.vireleo_bootstrap_initial_admin(
           $1::uuid,
           $2::text,
           $3::text,
           $4::text,
           $5::text
         )`,
        [
          createdAuthUserId,
          input.email,
          input.fullName,
          input.title ?? 'Program Operations Lead',
          input.adminCode ?? 'ADM-001',
        ]
      );

      const created = res.rows[0];
      await client.query(
        `SELECT public.vireleo_append_bootstrap_audit_log(
           $1::uuid,
           $2::text,
           $3::text,
           $4::text
         )`,
        [
          created.user_id,
          input.fullName,
          created.email,
          'Initial Super Admin bootstrapped via isolated CLI procedure.',
        ]
      );

      await client.query('COMMIT');
      console.log(
        `Bootstrap completed for ${created.email} (userId=${created.user_id}, adminProfileId=${created.admin_profile_id}).`
      );
    } catch (dbErr) {
      await client.query('ROLLBACK').catch(() => undefined);
      if (createdAuthUserId) {
        await supabaseAdmin.auth.admin.deleteUser(createdAuthUserId).catch(() => undefined);
      }
      throw dbErr;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

run().catch((err) => {
  console.error('[bootstrap-admin] Failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
