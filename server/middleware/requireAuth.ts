import type { NextFunction, Request, Response } from 'express';
import {
  isDatabaseConfigured,
  isSupabaseAuthConfigured,
} from '../config/env.ts';
import {
  loadAuthenticatedUserContext,
  resolveAuthIdentityByAuthUserId,
  type AuthenticatedUserContext,
} from '../db/withRlsContext.ts';
import {
  assertJwtFormat,
  getSupabaseAuthClient,
} from '../lib/supabaseClients.ts';

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUserContext;
  accessToken?: string;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

/**
 * Verifies the Bearer JWT via the unprivileged Supabase Auth client, resolves
 * the mapped `public.users` account via `vireleo_resolve_auth_identity`, enforces
 * `account_status === 'Active'`, and hydrates role profile state under
 * `vireleo_app` RLS.
 */
export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!isSupabaseAuthConfigured() || !isDatabaseConfigured()) {
    res.status(503).json({
      error: 'Authentication services are not configured on the server.',
    });
    return;
  }

  const rawToken = extractBearerToken(req);
  if (!rawToken) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  let jwt: string;
  try {
    jwt = assertJwtFormat(rawToken);
  } catch {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  try {
    const supabaseAuth = getSupabaseAuthClient();
    const { data, error } = await supabaseAuth.auth.getUser(jwt);

    if (error || !data?.user?.id) {
      res.status(401).json({ error: 'Invalid or expired session.' });
      return;
    }

    const identity = await resolveAuthIdentityByAuthUserId(data.user.id);
    if (!identity) {
      res.status(403).json({
        error: 'Account is not provisioned for portal access.',
      });
      return;
    }

    if (identity.accountStatus !== 'Active') {
      res.status(403).json({
        error: 'Account has been deactivated.',
      });
      return;
    }

    const userContext = await loadAuthenticatedUserContext(identity);
    if (!userContext) {
      res.status(403).json({
        error: 'Active role profile could not be verified.',
      });
      return;
    }

    req.authUser = userContext;
    req.accessToken = jwt;
    next();
  } catch (err) {
    console.error('[requireAuth] Verification failure:', err);
    res.status(500).json({ error: 'Authentication verification failed.' });
  }
}
