import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.ts';
import {
  appendSetCookie,
  serializeCookie,
  type ParsedRequestWithCookies,
} from './cookies.ts';

export const REFRESH_COOKIE_NAME = 'vireleo_rt';
export const CSRF_COOKIE_NAME = 'vireleo_csrf';
export const CSRF_HEADER_NAME = 'x-csrf-token';

export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

function getRequestOriginCandidate(req: Request): string | null {
  const originHeader = req.headers.origin;
  if (typeof originHeader === 'string' && originHeader.trim()) {
    try {
      return new URL(originHeader.trim()).origin;
    } catch {
      return null;
    }
  }

  const refererHeader = req.headers.referer;
  if (typeof refererHeader === 'string' && refererHeader.trim()) {
    try {
      return new URL(refererHeader.trim()).origin;
    } catch {
      return null;
    }
  }

  return null;
}

export function isRequestFromAllowedOrigin(req: Request): boolean {
  const requestOrigin = getRequestOriginCandidate(req);
  if (!requestOrigin) {
    // Allow non-browser or same-host calls lacking Origin/Referer only when Host matches localhost in dev
    if (!env.isProduction && typeof req.headers.host === 'string') {
      const devHostOrigin = `http://${req.headers.host}`;
      return env.allowedOrigins.includes(devHostOrigin);
    }
    return false;
  }

  if (env.allowedOrigins.includes(requestOrigin)) {
    return true;
  }

  // Also allow exact same-origin match against request Host header (e.g. dynamic Cloud Run / Vercel preview hosts)
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  if (typeof host === 'string' && host.trim()) {
    const primaryProto = String(proto).split(',')[0].trim();
    const primaryHost = host.split(',')[0].trim();
    return requestOrigin === `${primaryProto}://${primaryHost}`;
  }

  return false;
}

/**
 * Verifies Origin/Referer on state-changing auth cookie endpoints and checks
 * constant-time equality between `X-CSRF-Token` header and `vireleo_csrf` cookie
 * whenever the refresh cookie is present.
 */
export function requireCsrfProtection(
  req: ParsedRequestWithCookies,
  res: Response,
  next: NextFunction
): void {
  if (!isRequestFromAllowedOrigin(req)) {
    res.status(403).json({
      error: 'Request origin is not permitted.',
    });
    return;
  }

  const hasRefreshCookie = Boolean(req.cookies?.[REFRESH_COOKIE_NAME]);
  if (!hasRefreshCookie) {
    // Fallback mode: caller must supply an explicit JSON body refresh token rather than relying on cookies
    next();
    return;
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME] ?? '';
  const headerRaw = req.headers[CSRF_HEADER_NAME];
  const headerToken = typeof headerRaw === 'string' ? headerRaw.trim() : '';

  if (!cookieToken || !headerToken) {
    res.status(403).json({
      error: 'Missing CSRF verification token.',
    });
    return;
  }

  const a = Buffer.from(cookieToken, 'utf8');
  const b = Buffer.from(headerToken, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.status(403).json({
      error: 'Invalid CSRF verification token.',
    });
    return;
  }

  next();
}

export function setAuthRefreshCookies(
  res: Response,
  refreshToken: string,
  csrfToken: string,
  isHttpsRequest: boolean
): void {
  const secure = env.isProduction || isHttpsRequest || env.cookieSameSite === 'none';
  const sameSite = env.cookieSameSite;
  const partitioned = env.enablePartitionedCookies && secure;

  appendSetCookie(
    res,
    serializeCookie(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      secure,
      sameSite,
      partitioned,
      path: '/api/auth',
      maxAgeSeconds: 60 * 60 * 24 * 7,
    })
  );

  appendSetCookie(
    res,
    serializeCookie(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      secure,
      sameSite,
      partitioned,
      path: '/api/auth',
      maxAgeSeconds: 60 * 60 * 24 * 7,
    })
  );
}

export function clearAuthRefreshCookies(
  res: Response,
  isHttpsRequest: boolean
): void {
  const secure = env.isProduction || isHttpsRequest || env.cookieSameSite === 'none';
  const sameSite = env.cookieSameSite;
  const partitioned = env.enablePartitionedCookies && secure;

  appendSetCookie(
    res,
    serializeCookie(REFRESH_COOKIE_NAME, '', {
      httpOnly: true,
      secure,
      sameSite,
      partitioned,
      path: '/api/auth',
      maxAgeSeconds: 0,
    })
  );

  appendSetCookie(
    res,
    serializeCookie(CSRF_COOKIE_NAME, '', {
      httpOnly: false,
      secure,
      sameSite,
      partitioned,
      path: '/api/auth',
      maxAgeSeconds: 0,
    })
  );
}
