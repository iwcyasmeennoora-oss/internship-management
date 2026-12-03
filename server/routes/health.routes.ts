import { Router } from 'express';
import {
  isDatabaseConfigured,
  isSupabaseAdminConfigured,
  isSupabaseAuthConfigured,
} from '../config/env.ts';

export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'vireleo-backend',
    phase: '2A',
    databaseConfigured: isDatabaseConfigured(),
    authConfigured: isSupabaseAuthConfigured(),
    adminAuthConfigured: isSupabaseAdminConfigured(),
    timestamp: new Date().toISOString(),
  });
});
