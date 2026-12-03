import dotenv from 'dotenv';
import { z } from 'zod';

// Load local .env if present (no-op in environments injecting process.env directly)
dotenv.config();

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  APP_URL: z.string().trim().optional().default(''),
  CORS_ORIGINS: z.string().trim().optional().default(''),
  DATABASE_URL: z.string().trim().optional().default(''),
  DATABASE_SSL: z.enum(['true', 'false']).optional().default('true'),
  SUPABASE_URL: z.string().trim().optional().default(''),
  SUPABASE_ANON_KEY: z.string().trim().optional().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().optional().default(''),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).optional().default('lax'),
  ENABLE_PARTITIONED_COOKIES: z.enum(['true', 'false']).optional().default('false'),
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
    candidates.add(`http://localhost:${raw.PORT}`);
    candidates.add(`http://127.0.0.1:${raw.PORT}`);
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

export const env = {
  nodeEnv: raw.NODE_ENV,
  isProduction: raw.NODE_ENV === 'production',
  port: raw.PORT,
  allowedOrigins: parseAllowedOrigins(),
  databaseUrl: raw.DATABASE_URL,
  databaseSsl: raw.DATABASE_SSL === 'true',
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
