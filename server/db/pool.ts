import type { PoolClient, PoolConfig } from 'pg';
import { Pool } from 'pg';
import { env, isDatabaseConfigured } from '../config/env.ts';

const EXPECTED_RUNTIME_ROLE = 'vireleo_runtime';
const EXPECTED_APP_ROLE = 'vireleo_app';
const EXPECTED_DATABASE_NAME = 'postgres';
const EXPECTED_SESSION_POOLER_PORT = '5432';

let poolInstance: Pool | null = null;
let runtimeVerified = false;

export interface DatabaseStartupVerificationResult {
  configured: boolean;
  connected: boolean;
  verified: boolean;
  sessionUser?: string;
  applicationRole?: string;
  databaseName?: string;
}

function buildSslConfig(): PoolConfig['ssl'] {
  if (!env.databaseSsl) {
    if (env.isProduction) {
      throw new Error(
        'DATABASE_SSL=false is not permitted in production environments.'
      );
    }
    return false;
  }

  if (env.databaseCaCert) {
    return {
      rejectUnauthorized: true,
      ca: env.databaseCaCert,
    };
  }

  return {
    rejectUnauthorized: env.databaseSslRejectUnauthorized,
  };
}

/**
 * Validates that DATABASE_URL uses PostgreSQL over the expected restricted
 * runtime role (`vireleo_runtime` or Supabase Session Pooler
 * `vireleo_runtime.<project-ref>`), targets the `postgres` database, and does
 * not configure `postgres` admin credentials or Transaction Pooler port 6543.
 * Never prints or includes raw connection strings or passwords in errors.
 */
export function assertValidRuntimeDatabaseUrl(rawUrl: string): void {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(
      'DATABASE_URL must be a valid postgresql:// connection URI.'
    );
  }

  if (parsed.protocol !== 'postgresql:' && parsed.protocol !== 'postgres:') {
    throw new Error(
      'DATABASE_URL must use postgresql:// or postgres:// protocol.'
    );
  }

  const dbName = parsed.pathname.replace(/^\//, '');
  if (dbName !== EXPECTED_DATABASE_NAME) {
    throw new Error(
      `DATABASE_URL must target the "${EXPECTED_DATABASE_NAME}" database.`
    );
  }

  if (parsed.port && parsed.port !== EXPECTED_SESSION_POOLER_PORT) {
    throw new Error(
      `DATABASE_URL must use port ${EXPECTED_SESSION_POOLER_PORT} (Supabase Session Pooler).`
    );
  }

  const username = decodeURIComponent(parsed.username || '');
  const isExpectedRuntimeUser =
    username === EXPECTED_RUNTIME_ROLE ||
    username.startsWith(`${EXPECTED_RUNTIME_ROLE}.`);

  if (!isExpectedRuntimeUser) {
    throw new Error(
      `DATABASE_URL must authenticate as restricted role "${EXPECTED_RUNTIME_ROLE}" (or "${EXPECTED_RUNTIME_ROLE}.<project-ref>" via Supabase Session Pooler), never as an administrator role.`
    );
  }
}

export function getDbPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_URL is not configured on the server.');
  }

  if (!poolInstance) {
    assertValidRuntimeDatabaseUrl(env.databaseUrl);

    poolInstance = new Pool({
      connectionString: env.databaseUrl,
      ssl: buildSslConfig(),
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      statement_timeout: 15_000,
    });

    poolInstance.on('error', (err) => {
      runtimeVerified = false;
      console.error('[pg-pool] Unexpected idle client error:', err.message);
    });
  }

  return poolInstance;
}

export async function withPgClient<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const pool = getDbPool();
  const client = await pool.connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}

export function isDatabaseRuntimeVerified(): boolean {
  return runtimeVerified;
}

/**
 * Verifies live connectivity and strict runtime security guarantees:
 *  - Session login role is `vireleo_runtime` (not `postgres` or any other role)
 *  - Role is NOSUPERUSER, NOBYPASSRLS, NOCREATEDB, and NOCREATEROLE
 *  - Role is a member of `vireleo_app`
 *  - `SET LOCAL ROLE vireleo_app` succeeds inside a transaction and `vireleo_app`
 *    itself is NOSUPERUSER and NOBYPASSRLS
 */
export async function verifyDatabaseRuntimeSecurity(): Promise<DatabaseStartupVerificationResult> {
  if (!isDatabaseConfigured()) {
    runtimeVerified = false;
    return {
      configured: false,
      connected: false,
      verified: false,
    };
  }

  assertValidRuntimeDatabaseUrl(env.databaseUrl);

  return withPgClient(async (client) => {
    const roleCheck = await client.query<{
      database_name: string;
      session_user: string;
      current_user: string;
      is_superuser: boolean;
      bypass_rls: boolean;
      can_create_db: boolean;
      can_create_role: boolean;
      is_vireleo_app_member: boolean;
    }>(`
      SELECT
        current_database() AS database_name,
        session_user::text AS session_user,
        current_user::text AS current_user,
        r.rolsuper AS is_superuser,
        r.rolbypassrls AS bypass_rls,
        r.rolcreatedb AS can_create_db,
        r.rolcreaterole AS can_create_role,
        pg_has_role(session_user, 'vireleo_app', 'MEMBER') AS is_vireleo_app_member
      FROM pg_roles r
      WHERE r.rolname = session_user
      LIMIT 1
    `);

    const row = roleCheck.rows[0];
    if (!row) {
      throw new Error(
        'Database startup verification failed: unable to inspect active PostgreSQL session role.'
      );
    }

    if (row.database_name !== EXPECTED_DATABASE_NAME) {
      throw new Error(
        `Database startup verification failed: expected database "${EXPECTED_DATABASE_NAME}".`
      );
    }

    if (row.session_user !== EXPECTED_RUNTIME_ROLE) {
      throw new Error(
        `Database startup verification failed: session role must be "${EXPECTED_RUNTIME_ROLE}", got "${row.session_user}".`
      );
    }

    if (row.is_superuser) {
      throw new Error(
        `Database startup verification failed: role "${row.session_user}" must not be a superuser.`
      );
    }

    if (row.bypass_rls) {
      throw new Error(
        `Database startup verification failed: role "${row.session_user}" must not have BYPASSRLS.`
      );
    }

    if (row.can_create_db || row.can_create_role) {
      throw new Error(
        `Database startup verification failed: role "${row.session_user}" must have NOCREATEDB and NOCREATEROLE.`
      );
    }

    if (!row.is_vireleo_app_member) {
      throw new Error(
        `Database startup verification failed: role "${row.session_user}" must be a member of "${EXPECTED_APP_ROLE}".`
      );
    }

    await client.query('BEGIN');
    try {
      await client.query('SET LOCAL ROLE vireleo_app');
      const appRoleCheck = await client.query<{
        active_role: string;
        app_is_superuser: boolean;
        app_bypass_rls: boolean;
      }>(`
        SELECT
          current_user::text AS active_role,
          r.rolsuper AS app_is_superuser,
          r.rolbypassrls AS app_bypass_rls
        FROM pg_roles r
        WHERE r.rolname = current_user
        LIMIT 1
      `);

      const appRow = appRoleCheck.rows[0];
      if (!appRow || appRow.active_role !== EXPECTED_APP_ROLE) {
        throw new Error(
          `Database startup verification failed: unable to switch to "${EXPECTED_APP_ROLE}".`
        );
      }
      if (appRow.app_is_superuser || appRow.app_bypass_rls) {
        throw new Error(
          `Database startup verification failed: "${EXPECTED_APP_ROLE}" must remain NOSUPERUSER and NOBYPASSRLS.`
        );
      }

      await client.query('ROLLBACK');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    }

    runtimeVerified = true;
    return {
      configured: true,
      connected: true,
      verified: true,
      sessionUser: row.session_user,
      applicationRole: EXPECTED_APP_ROLE,
      databaseName: row.database_name,
    };
  });
}

export async function closeDbPool(): Promise<void> {
  runtimeVerified = false;
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
  }
}
