import type { PoolClient } from 'pg';
import { Pool } from 'pg';
import { env, isDatabaseConfigured } from '../config/env.ts';

let poolInstance: Pool | null = null;

export function getDbPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_URL is not configured on the server.');
  }

  if (!poolInstance) {
    poolInstance = new Pool({
      connectionString: env.databaseUrl,
      ssl: env.databaseSsl ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      statement_timeout: 15_000,
    });

    poolInstance.on('error', (err) => {
      console.error('[pg-pool] Unexpected idle client error:', err.message);
    });
  }

  return poolInstance;
}

export async function withPgClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const pool = getDbPool();
  const client = await pool.connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}

export async function closeDbPool(): Promise<void> {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
  }
}
