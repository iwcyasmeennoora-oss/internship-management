import dotenv from 'dotenv';
import { z } from 'zod';

// Load local .env if present (no-op in environments injecting process.env directly)
dotenv.config();

const emptyToUndefined = (val: unknown) =>
  typeof val === 'string' && val.trim() === '' ? undefined : val;

const EnvSchema = z.object({
  NODE_ENV: z.preprocess(
    emptyToUndefined,
    z.enum(['development', 'test', 'production']).default('development')
  ),
  PORT: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(65535).default(3000)
  ),
  SERVER_PORT: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(65535).optional()
  ),
  APP_URL: z.string().trim().optional().default(''),
  CORS_ORIGINS: z.string().trim().optional().default(''),
  DATABASE_URL: z.string().trim().optional().default(''),
  DATABASE_SSL: z.preprocess(
    emptyToUndefined,
    z.enum(['true', 'false']).optional().default('true')
  ),
  DATABASE_SSL_REJECT_UNAUTHORIZED: z.preprocess(
    emptyToUndefined,
    z.enum(['true', 'false']).optional()
  ),
  DATABASE_CA_CERT: z.string().trim().optional().default(''),
  REQUIRE_DB_ON_STARTUP: z.preprocess(
    emptyToUndefined,
    z.enum(['true', 'false']).optional().default('false')
  ),
  SUPABASE_URL: z.string().trim().optional().default(''),
  SUPABASE_ANON_KEY: z.string().trim().optional().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().optional().default(''),
  COOKIE_SAME_SITE: z.preprocess(
    emptyToUndefined,
    z.enum(['lax', 'strict', 'none']).optional().default('lax')
  ),
  ENABLE_PARTITIONED_COOKIES: z.preprocess(
    emptyToUndefined,
    z.enum(['true', 'false']).optional().default('false')
  ),
  BOOTSTRAP_ADMIN_SECRET: z.string().trim().optional().default(''),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  const formatted = parsed.error.issues
    .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
    .join('; ');
  throw new Error(`Invalid server environment configuration: ${formatted}`);
}

const raw = parsed.data;
const effectivePort =
  raw.SERVER_PORT ??
  (raw.NODE_ENV === 'production' && raw.PORT !== 8080 ? raw.PORT : 3000);

function parseAllowedOrigins(): string[] {
  const candidates = new Set<string>();

  for (const entry of raw.CORS_ORIGINS.split(',')) {
    const trimmed = entry.trim();
    if (!trimmed || trimmed === '*') continue;
    try {
      candidates.add(new URL(trimmed).origin);
    } catch {
      // Ignore invalid origin placeholders such as "MY_APP_URL"
    }
  }

  if (raw.APP_URL) {
    try {
      candidates.add(new URL(raw.APP_URL).origin);
    } catch {
      // Ignore placeholder APP_URL values
    }
  }

  if (raw.NODE_ENV !== 'production') {
    candidates.add(`http://localhost:${effectivePort}`);
    candidates.add(`http://127.0.0.1:${effectivePort}`);
  }

  return Array.from(candidates);
}

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

const normalizedCaCert = raw.DATABASE_CA_CERT
  ? raw.DATABASE_CA_CERT.replace(/\\n/g, '\n')
  : '';

export const env = {
  nodeEnv: raw.NODE_ENV,
  isProduction: raw.NODE_ENV === 'production',
  port: effectivePort,
  allowedOrigins: parseAllowedOrigins(),
  databaseUrl: raw.DATABASE_URL,
  databaseSsl: raw.DATABASE_SSL === 'true',
  databaseCaCert: normalizedCaCert,
  databaseSslRejectUnauthorized:
    raw.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false',
  requireDbOnStartup: raw.REQUIRE_DB_ON_STARTUP === 'true',
  supabaseUrl: isValidHttpUrl(raw.SUPABASE_URL) ? raw.SUPABASE_URL : '',
  supabaseAnonKey: raw.SUPABASE_ANON_KEY,
  supabaseServiceRoleKey: raw.SUPABASE_SERVICE_ROLE_KEY,
  cookieSameSite: raw.COOKIE_SAME_SITE,
  enablePartitionedCookies: raw.ENABLE_PARTITIONED_COOKIES === 'true',
  bootstrapAdminSecret: raw.BOOTSTRAP_ADMIN_SECRET,
} as const;

export function isDatabaseConfigured(): boolean {
  return Boolean(env.databaseUrl);
}

export function isSupabaseAuthConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey);
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabaseServiceRoleKey);
}

export function isBootstrapSecretConfigured(): boolean {
  return env.bootstrapAdminSecret.length >= 32;
}
