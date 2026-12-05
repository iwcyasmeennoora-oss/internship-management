import { Router } from 'express';
import {
  isDatabaseConfigured,
  isSupabaseAdminConfigured,
  isSupabaseAuthConfigured,
} from '../config/env.ts';
import { isDatabaseRuntimeVerified } from '../db/pool.ts';
import { withSystemRlsTransaction } from '../db/withRlsContext.ts';

export const healthRouter = Router();

healthRouter.get('/health', async (_req, res) => {
  const databaseConfigured = isDatabaseConfigured();
  const authConfigured = isSupabaseAuthConfigured();
  const adminAuthConfigured = isSupabaseAdminConfigured();

  if (!databaseConfigured) {
    res.status(200).json({
      status: 'ok',
      service: 'vireleo-backend',
      phase: '2B',
      databaseConfigured: false,
      authConfigured,
      adminAuthConfigured,
      database: {
        configured: false,
        connected: false,
        runtimeVerified: false,
        rlsRoleActive: false,
      },
      timestamp: new Date().toISOString(),
    });
    return;
  }

  try {
    const rlsPing = await withSystemRlsTransaction(async (client) => {
      const check = await client.query<{ ok: number; active_role: string }>(
        `SELECT 1 AS ok, current_user::text AS active_role`
      );
      return check.rows[0];
    });

    const rlsRoleActive = rlsPing?.active_role === 'vireleo_app';

    res.status(rlsPing?.ok === 1 && rlsRoleActive ? 200 : 503).json({
      status: rlsPing?.ok === 1 && rlsRoleActive ? 'ok' : 'degraded',
      service: 'vireleo-backend',
      phase: '2B',
      databaseConfigured: true,
      authConfigured,
      adminAuthConfigured,
      database: {
        configured: true,
        connected: rlsPing?.ok === 1,
        runtimeVerified: isDatabaseRuntimeVerified(),
        rlsRoleActive,
      },
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: 'degraded',
      service: 'vireleo-backend',
      phase: '2B',
      databaseConfigured: true,
      authConfigured,
      adminAuthConfigured,
      database: {
        configured: true,
        connected: false,
        runtimeVerified: isDatabaseRuntimeVerified(),
        rlsRoleActive: false,
      },
      timestamp: new Date().toISOString(),
    });
  }
});
