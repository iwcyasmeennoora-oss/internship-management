import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env, isSupabaseAdminConfigured, isSupabaseAuthConfigured } from '../config/env.ts';
import { assertUuid } from '../db/withRlsContext.ts';

const JWT_SHAPE_REGEX = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

let authClientInstance: SupabaseClient | null = null;
let adminClientInstance: SupabaseClient | null = null;

/**
 * Unprivileged Supabase Auth client initialized strictly with the
 * anon/publishable key. Used for `signInWithPassword`, `refreshSession`,
 * `resetPasswordForEmail`, and `getUser(jwt)`.
 */
export function getSupabaseAuthClient(): SupabaseClient {
  if (!isSupabaseAuthConfigured()) {
    throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY must be configured on the server.');
  }

  if (!authClientInstance) {
    authClientInstance = createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  return authClientInstance;
}

/**
 * Request-scoped anon client carrying a single caller's Bearer JWT so
 * user-initiated calls like `auth.updateUser({ password })` never share or
 * overwrite session state across concurrent requests.
 */
export function createScopedSupabaseAuthClient(accessToken: string): SupabaseClient {
  if (!isSupabaseAuthConfigured()) {
    throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY must be configured on the server.');
  }
  assertJwtFormat(accessToken);

  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

/**
 * Privileged Supabase Admin Auth client initialized strictly with the
 * service-role key. Reserved exclusively for server-side Auth administration
 * (`createUser`, `inviteUserByEmail`, `deleteUser`, `updateUserById`, and
 * `admin.signOut(jwt, scope)`). Never used for password sign-in or refresh.
 */
export function getSupabaseAdminClient(): SupabaseClient {
  if (!isSupabaseAdminConfigured()) {
    throw new Error(
      'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured on the server.'
    );
  }

  if (!adminClientInstance) {
    adminClientInstance = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  return adminClientInstance;
}

export function assertJwtFormat(token: string): string {
  const trimmed = token.trim();
  if (!JWT_SHAPE_REGEX.test(trimmed)) {
    throw new Error('Expected a valid JWT access token (not a UUID or opaque ID).');
  }
  return trimmed;
}

/**
 * Globally revokes all active sessions/refresh tokens for the holder of `jwt`
 * using `@supabase/supabase-js` v2 `auth.admin.signOut(jwt, 'global')`.
 * Explicitly validates that a JWT (and never a user UUID) is passed.
 */
export async function adminGlobalSignOutByJwt(jwt: string): Promise<void> {
  const validJwt = assertJwtFormat(jwt);
  const adminClient = getSupabaseAdminClient();
  const { error } = await adminClient.auth.admin.signOut(validJwt, 'global');
  if (error) {
    throw new Error(`Supabase global signOut failed: ${error.message}`);
  }
}

/**
 * Blocks or unblocks future logins and token refreshes for an `auth.users.id`
 * UUID using `auth.admin.updateUserById(authUserId, { ban_duration })`.
 * Used when an Admin deactivates or reactivates another user account without
 * possessing that target user's active JWT.
 */
export async function adminSetUserBanDuration(
  authUserId: string,
  banDuration: '876000h' | 'none'
): Promise<void> {
  const validAuthId = assertUuid(authUserId, 'authUserId');
  const adminClient = getSupabaseAdminClient();
  const { error } = await adminClient.auth.admin.updateUserById(validAuthId, {
    ban_duration: banDuration,
  });
  if (error) {
    throw new Error(`Supabase user ban update failed: ${error.message}`);
  }
}
