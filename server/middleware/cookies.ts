import type { NextFunction, Request, Response } from 'express';

export interface ParsedRequestWithCookies extends Request {
  cookies: Record<string, string>;
}

export interface CookieSerializeOptions {
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: 'lax' | 'strict' | 'none';
  partitioned?: boolean;
  path?: string;
  maxAgeSeconds?: number;
}

export function parseCookieHeader(header: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!header) return result;

  for (const part of header.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const rawKey = part.slice(0, eqIndex).trim();
    const rawVal = part.slice(eqIndex + 1).trim();
    if (!rawKey) continue;
    try {
      result[decodeURIComponent(rawKey)] = decodeURIComponent(rawVal);
    } catch {
      result[rawKey] = rawVal;
    }
  }

  return result;
}

export function parseCookiesMiddleware(
  req: ParsedRequestWithCookies,
  _res: Response,
  next: NextFunction
): void {
  req.cookies = parseCookieHeader(req.headers.cookie);
  next();
}

export function serializeCookie(
  name: string,
  value: string,
  options: CookieSerializeOptions = {}
): string {
  const segments = [`${encodeURIComponent(name)}=${encodeURIComponent(value)}`];
  segments.push(`Path=${options.path ?? '/'}`);

  if (typeof options.maxAgeSeconds === 'number') {
    segments.push(`Max-Age=${Math.max(0, Math.floor(options.maxAgeSeconds))}`);
  }
  if (options.httpOnly) {
    segments.push('HttpOnly');
  }
  if (options.secure) {
    segments.push('Secure');
  }
  if (options.sameSite) {
    const formatted =
      options.sameSite.charAt(0).toUpperCase() + options.sameSite.slice(1);
    segments.push(`SameSite=${formatted}`);
  }
  if (options.partitioned && options.secure) {
    segments.push('Partitioned');
  }

  return segments.join('; ');
}

export function appendSetCookie(res: Response, serializedCookie: string): void {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', serializedCookie);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, serializedCookie]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), serializedCookie]);
  }
}
