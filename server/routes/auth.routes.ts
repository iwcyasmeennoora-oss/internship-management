import { isIP } from 'node:net';
import { Router, type Request, type Response } from 'express';
import {
  env,
  isDatabaseConfigured,
  isSupabaseAdminConfigured,
  isSupabaseAuthConfigured,
} from '../config/env.ts';
import {
  appendAuthAuditLog,
  linkPreprovisionedUserByVerifiedEmail,
  loadAuthenticatedUserContext,
  recordUserLoginTimestamp,
  resolveAuthIdentityByAuthUserId,
} from '../db/withRlsContext.ts';
import {
  adminGlobalSignOutByJwt,
  assertJwtFormat,
  createScopedSupabaseAuthClient,
  getSupabaseAuthClient,
} from '../lib/supabaseClients.ts';
import type { ParsedRequestWithCookies } from '../middleware/cookies.ts';
import {
  clearAuthRefreshCookies,
  generateCsrfToken,
  REFRESH_COOKIE_NAME,
  requireCsrfProtection,
  setAuthRefreshCookies,
} from '../middleware/csrf.ts';
import { createRateLimiter } from '../middleware/rateLimit.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/requireAuth.ts';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  refreshSchema,
} from '../validators/auth.schemas.ts';

export const authRouter = Router();

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  keyPrefix: 'auth-login',
});

const refreshLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 40,
  keyPrefix: 'auth-refresh',
});

const forgotPasswordLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
  keyPrefix: 'auth-forgot-password',
});

function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') {
    return proto.split(',')[0].trim().toLowerCase() === 'https';
  }
  return false;
}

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

function resolveAllowedRedirectOrigin(req: Request): string | undefined {
  const originHeader = req.headers.origin;
  if (typeof originHeader === 'string' && originHeader.trim()) {
    try {
      const origin = new URL(originHeader.trim()).origin;
      if (env.allowedOrigins.includes(origin)) {
        return origin;
      }
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
      if (typeof host === 'string' && host.trim()) {
        const expectedOrigin = `${String(proto).split(',')[0].trim()}://${host
          .split(',')[0]
          .trim()}`;
        if (origin === expectedOrigin) {
          return origin;
        }
      }
    } catch {
      // Ignore malformed origin header
    }
  }

  return env.allowedOrigins[0];
}

function formatValidationError(
  issues: Array<{ path: Array<PropertyKey>; message: string }>
): string {
  const first = issues[0];
  if (!first) return 'Invalid request payload.';
  const field = first.path.length > 0 ? `${first.path.join('.')}: ` : '';
  return `${field}${first.message}`;
}

authRouter.post('/login', loginLimiter, async (req: Request, res: Response) => {
  if (!isDatabaseConfigured() || !isSupabaseAuthConfigured()) {
    res.status(503).json({
      error:
        'Authentication and database services are not configured on the server.',
    });
    return;
  }

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatValidationError(parsed.error.issues) });
    return;
  }

  const email = parsed.data.email.trim().toLowerCase();
  const { password, preferMemoryRefresh } = parsed.data;
  const ipAddress = extractClientIp(req);

  try {
    const supabaseAuth = getSupabaseAuthClient();
    const { data, error } = await supabaseAuth.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data?.user?.id || !data?.session?.access_token) {
      await appendAuthAuditLog({
        action: 'AUTH_LOGIN_BLOCKED',
        actorUserId: null,
        actorLabel: 'System Auth Gate',
        entityId: null,
        relatedRecord: email,
        description: 'Rejected login attempt with invalid or unconfirmed credentials.',
        ipAddress,
      }).catch(() => undefined);

      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const authUser = data.user;
    const session = data.session;

    let identity = await resolveAuthIdentityByAuthUserId(authUser.id);
    if (!identity) {
      identity = await linkPreprovisionedUserByVerifiedEmail({
        authUserId: authUser.id,
        email: authUser.email ?? email,
        emailConfirmedAt: authUser.email_confirmed_at,
      });

      if (identity) {
        await appendAuthAuditLog({
          action: 'AUTH_LINK_PREPROVISIONED_USER',
          actorUserId: null,
          actorLabel: 'System Auth Gate',
          entityId: identity.userId,
          relatedRecord: authUser.email ?? email,
          description:
            'Linked verified Supabase Auth identity to pre-provisioned active portal user.',
          updatedValue: `auth_user_id=${authUser.id}`,
          ipAddress,
        }).catch(() => undefined);
      }
    }

    if (!identity || identity.accountStatus !== 'Active') {
      if (isSupabaseAdminConfigured()) {
        await adminGlobalSignOutByJwt(session.access_token).catch(() => undefined);
      }
      clearAuthRefreshCookies(res, isHttpsRequest(req));

      await appendAuthAuditLog({
        action: 'AUTH_LOGIN_BLOCKED',
        actorUserId: null,
        actorLabel: 'System Auth Gate',
        entityId: identity?.userId ?? null,
        relatedRecord: authUser.email ?? email,
        description: identity
          ? 'Blocked login for deactivated VIRELEO portal account.'
          : 'Blocked login for unprovisioned Supabase Auth account.',
        ipAddress,
      }).catch(() => undefined);

      res.status(403).json({
        error: identity
          ? 'Your VIRELEO portal account has been deactivated. Contact an administrator.'
          : 'Your account is not provisioned for VIRELEO portal access.',
      });
      return;
    }

    const userContext = await loadAuthenticatedUserContext(identity);
    if (!userContext) {
      if (isSupabaseAdminConfigured()) {
        await adminGlobalSignOutByJwt(session.access_token).catch(() => undefined);
      }
      clearAuthRefreshCookies(res, isHttpsRequest(req));
      res.status(403).json({
        error: 'Active role profile could not be verified.',
      });
      return;
    }

    await recordUserLoginTimestamp(userContext.userId);
    await appendAuthAuditLog({
      action: 'AUTH_LOGIN',
      actorUserId: userContext.userId,
      actorLabel: userContext.fullName,
      entityId: userContext.userId,
      relatedRecord: userContext.email,
      description: `Authenticated portal session (${userContext.role}).`,
      ipAddress,
    }).catch(() => undefined);

    const csrfToken = generateCsrfToken();
    setAuthRefreshCookies(
      res,
      session.refresh_token,
      csrfToken,
      isHttpsRequest(req)
    );

    res.status(200).json({
      accessToken: session.access_token,
      expiresAt: session.expires_at ?? null,
      csrfToken,
      user: userContext,
      ...(preferMemoryRefresh ? { refreshToken: session.refresh_token } : {}),
    });
  } catch (err) {
    console.error('[auth/login] Unexpected error:', err);
    res.status(500).json({ error: 'Authentication service error.' });
  }
});

authRouter.post(
  '/refresh',
  refreshLimiter,
  requireCsrfProtection,
  async (req: ParsedRequestWithCookies, res: Response) => {
    if (!isDatabaseConfigured() || !isSupabaseAuthConfigured()) {
      res.status(503).json({
        error:
          'Authentication and database services are not configured on the server.',
      });
      return;
    }

    const parsed = refreshSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: formatValidationError(parsed.error.issues) });
      return;
    }

    const cookieToken = req.cookies?.[REFRESH_COOKIE_NAME]?.trim() ?? '';
    const bodyToken = parsed.data.refreshToken?.trim() ?? '';
    const refreshToken = cookieToken || bodyToken;
    const usedMemoryFallback = !cookieToken && Boolean(bodyToken);

    if (!refreshToken) {
      res.status(401).json({ error: 'No active session refresh token.' });
      return;
    }

    try {
      const supabaseAuth = getSupabaseAuthClient();
      const { data, error } = await supabaseAuth.auth.refreshSession({
        refresh_token: refreshToken,
      });

      if (error || !data?.session?.access_token || !data?.user?.id) {
        clearAuthRefreshCookies(res, isHttpsRequest(req));
        res.status(401).json({ error: 'Session expired. Please sign in again.' });
        return;
      }

      const identity = await resolveAuthIdentityByAuthUserId(data.user.id);
      if (!identity || identity.accountStatus !== 'Active') {
        if (isSupabaseAdminConfigured()) {
          await adminGlobalSignOutByJwt(data.session.access_token).catch(
            () => undefined
          );
        }
        clearAuthRefreshCookies(res, isHttpsRequest(req));
        res.status(403).json({
          error: identity
            ? 'Your VIRELEO portal account has been deactivated.'
            : 'Account is not provisioned for portal access.',
        });
        return;
      }

      const userContext = await loadAuthenticatedUserContext(identity);
      if (!userContext) {
        if (isSupabaseAdminConfigured()) {
          await adminGlobalSignOutByJwt(data.session.access_token).catch(
            () => undefined
          );
        }
        clearAuthRefreshCookies(res, isHttpsRequest(req));
        res.status(403).json({
          error: 'Active role profile could not be verified.',
        });
        return;
      }

      const csrfToken = generateCsrfToken();
      setAuthRefreshCookies(
        res,
        data.session.refresh_token,
        csrfToken,
        isHttpsRequest(req)
      );

      res.status(200).json({
        accessToken: data.session.access_token,
        expiresAt: data.session.expires_at ?? null,
        csrfToken,
        user: userContext,
        ...(usedMemoryFallback
          ? { refreshToken: data.session.refresh_token }
          : {}),
      });
    } catch (err) {
      console.error('[auth/refresh] Unexpected error:', err);
      res.status(500).json({ error: 'Session refresh failed.' });
    }
  }
);

authRouter.post(
  '/logout',
  requireCsrfProtection,
  async (req: ParsedRequestWithCookies, res: Response) => {
    const authHeader = req.headers.authorization;
    const rawBearer =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice('Bearer '.length).trim()
        : '';

    const ipAddress = extractClientIp(req);

    if (rawBearer && isSupabaseAuthConfigured() && isDatabaseConfigured()) {
      try {
        const jwt = assertJwtFormat(rawBearer);
        const supabaseAuth = getSupabaseAuthClient();
        const { data } = await supabaseAuth.auth.getUser(jwt);

        if (data?.user?.id) {
          const identity = await resolveAuthIdentityByAuthUserId(data.user.id);
          if (identity && identity.accountStatus === 'Active') {
            const userContext = await loadAuthenticatedUserContext(identity);
            if (userContext) {
              await appendAuthAuditLog({
                action: 'AUTH_LOGOUT',
                actorUserId: userContext.userId,
                actorLabel: userContext.fullName,
                entityId: userContext.userId,
                relatedRecord: userContext.email,
                description: 'Signed out and revoked active portal session.',
                ipAddress,
              }).catch(() => undefined);
            }
          }
        }

        if (isSupabaseAdminConfigured()) {
          await adminGlobalSignOutByJwt(jwt).catch(() => undefined);
        }
      } catch {
        // Ignore invalid/expired Bearer token during logout cleanup
      }
    }

    clearAuthRefreshCookies(res, isHttpsRequest(req));
    res.status(200).json({ ok: true });
  }
);

authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.status(200).json({ user: req.authUser });
});

authRouter.post(
  '/change-password',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const authUser = req.authUser;
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatValidationError(parsed.error.issues) });
      return;
    }

    const { currentPassword, newPassword } = parsed.data;
    const ipAddress = extractClientIp(req);
    const hasRefreshCookie = Boolean(
      (req as ParsedRequestWithCookies).cookies?.[REFRESH_COOKIE_NAME]
    );

    try {
      const supabaseAuth = getSupabaseAuthClient();

      // Re-authenticate current password before allowing password change
      const { data: verifyData, error: verifyError } =
        await supabaseAuth.auth.signInWithPassword({
          email: authUser.email,
          password: currentPassword,
        });

      if (
        verifyError ||
        !verifyData?.user?.id ||
        verifyData.user.id !== authUser.authUserId ||
        !verifyData.session?.access_token
      ) {
        res.status(400).json({ error: 'Current password is incorrect.' });
        return;
      }

      const scopedClient = createScopedSupabaseAuthClient(
        verifyData.session.access_token
      );
      const { error: updateError } = await scopedClient.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        res.status(400).json({
          error: updateError.message || 'Unable to update password.',
        });
        return;
      }

      await appendAuthAuditLog({
        action: 'AUTH_PASSWORD_CHANGED',
        actorUserId: authUser.userId,
        actorLabel: authUser.fullName,
        entityId: authUser.userId,
        relatedRecord: authUser.email,
        description:
          'User updated account password and revoked existing refresh tokens.',
        ipAddress,
      }).catch(() => undefined);

      // Globally revoke prior sessions/refresh tokens
      if (isSupabaseAdminConfigured()) {
        await adminGlobalSignOutByJwt(verifyData.session.access_token).catch(
          () => undefined
        );
      }

      // Issue a fresh post-revocation session so the active browser session stays seamless
      const { data: reauthData, error: reauthError } =
        await supabaseAuth.auth.signInWithPassword({
          email: authUser.email,
          password: newPassword,
        });

      if (!reauthError && reauthData?.session?.access_token) {
        const csrfToken = generateCsrfToken();
        setAuthRefreshCookies(
          res,
          reauthData.session.refresh_token,
          csrfToken,
          isHttpsRequest(req)
        );
        res.status(200).json({
          ok: true,
          requiresReauth: false,
          message: 'Password updated and prior sessions revoked.',
          accessToken: reauthData.session.access_token,
          expiresAt: reauthData.session.expires_at ?? null,
          csrfToken,
          ...(!hasRefreshCookie
            ? { refreshToken: reauthData.session.refresh_token }
            : {}),
        });
        return;
      }

      clearAuthRefreshCookies(res, isHttpsRequest(req));
      res.status(200).json({
        ok: true,
        requiresReauth: true,
        message:
          'Password updated and all active sessions revoked. Please sign in with your new password.',
      });
    } catch (err) {
      console.error('[auth/change-password] Unexpected error:', err);
      res.status(500).json({ error: 'Failed to update password.' });
    }
  }
);

authRouter.post(
  '/forgot-password',
  forgotPasswordLimiter,
  async (req: Request, res: Response) => {
    if (!isSupabaseAuthConfigured()) {
      res.status(503).json({
        error: 'Password recovery service is not configured on the server.',
      });
      return;
    }

    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatValidationError(parsed.error.issues) });
      return;
    }

    const email = parsed.data.email.trim().toLowerCase();
    const redirectOrigin = resolveAllowedRedirectOrigin(req);

    try {
      const supabaseAuth = getSupabaseAuthClient();
      const { error } = await supabaseAuth.auth.resetPasswordForEmail(
        email,
        redirectOrigin ? { redirectTo: redirectOrigin } : undefined
      );
      if (error) {
        console.warn('[auth/forgot-password] Provider warning:', error.message);
      }
    } catch (err) {
      console.warn('[auth/forgot-password] Provider request error:', err);
    }

    // Always return generic response to prevent account enumeration
    res.status(200).json({
      ok: true,
      message:
        'If an active VIRELEO account exists for that email, a password recovery link has been sent.',
    });
  }
);
