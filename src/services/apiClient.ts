import type { AuthSessionResponse, BackendHealthStatus } from '../types/auth';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface MemoryAuthState {
  accessToken: string | null;
  csrfToken: string | null;
  memoryRefreshToken: string | null;
}

// Held strictly in JS/React memory (never persisted in localStorage or sessionStorage)
const memoryAuthState: MemoryAuthState = {
  accessToken: null,
  csrfToken: null,
  memoryRefreshToken: null,
};

let refreshInFlight: Promise<AuthSessionResponse | null> | null = null;
const sessionExpiredListeners = new Set<() => void>();

export function subscribeSessionExpired(listener: () => void): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

function notifySessionExpired(): void {
  sessionExpiredListeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore listener cleanup errors
    }
  });
}

function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    if (key === 'vireleo_csrf') {
      try {
        return decodeURIComponent(part.slice(eqIndex + 1).trim());
      } catch {
        return part.slice(eqIndex + 1).trim();
      }
    }
  }
  return null;
}

export function getActiveCsrfToken(): string | null {
  return readCsrfCookie() || memoryAuthState.csrfToken;
}

export function setMemoryAuthTokens(params: {
  accessToken: string | null;
  csrfToken?: string | null;
  refreshToken?: string | null;
}): void {
  memoryAuthState.accessToken = params.accessToken;
  if (params.csrfToken !== undefined) {
    memoryAuthState.csrfToken = params.csrfToken;
  }
  if (params.refreshToken !== undefined) {
    memoryAuthState.memoryRefreshToken = params.refreshToken;
  }
}

export function clearMemoryAuthTokens(): void {
  memoryAuthState.accessToken = null;
  memoryAuthState.csrfToken = null;
  memoryAuthState.memoryRefreshToken = null;
}

export function getMemoryAccessToken(): string | null {
  return memoryAuthState.accessToken;
}

export function getMemoryRefreshToken(): string | null {
  return memoryAuthState.memoryRefreshToken;
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string; message?: string };
    return data.error || data.message || `Request failed (${response.status}).`;
  } catch {
    return `Request failed (${response.status}).`;
  }
}

export async function refreshAuthSession(): Promise<AuthSessionResponse | null> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      const csrf = getActiveCsrfToken();
      if (csrf) {
        headers['X-CSRF-Token'] = csrf;
      }

      const bodyPayload = memoryAuthState.memoryRefreshToken
        ? { refreshToken: memoryAuthState.memoryRefreshToken }
        : {};

      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify(bodyPayload),
      });

      if (!response.ok) {
        clearMemoryAuthTokens();
        return null;
      }

      const data = (await response.json()) as AuthSessionResponse;
      setMemoryAuthTokens({
        accessToken: data.accessToken,
        csrfToken: data.csrfToken,
        refreshToken: data.refreshToken ?? memoryAuthState.memoryRefreshToken,
      });
      return data;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export interface ApiFetchOptions extends RequestInit {
  skipAuth?: boolean;
  retryOnUnauthorized?: boolean;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const {
    skipAuth = false,
    retryOnUnauthorized = true,
    headers: customHeaders,
    ...rest
  } = options;

  const buildHeaders = (): Record<string, string> => {
    const next: Record<string, string> = {};
    if (customHeaders instanceof Headers) {
      customHeaders.forEach((v, k) => {
        next[k] = v;
      });
    } else if (Array.isArray(customHeaders)) {
      for (const [k, v] of customHeaders) {
        next[k] = v;
      }
    } else if (customHeaders) {
      Object.assign(next, customHeaders);
    }

    if (rest.body && !next['Content-Type']) {
      next['Content-Type'] = 'application/json';
    }
    if (!skipAuth && memoryAuthState.accessToken) {
      next.Authorization = `Bearer ${memoryAuthState.accessToken}`;
    }
    return next;
  };

  let response = await fetch(path, {
    ...rest,
    credentials: 'include',
    headers: buildHeaders(),
  });

  if (
    response.status === 401 &&
    !skipAuth &&
    retryOnUnauthorized &&
    !path.startsWith('/api/auth/login') &&
    !path.startsWith('/api/auth/refresh')
  ) {
    const refreshed = await refreshAuthSession();
    if (refreshed) {
      response = await fetch(path, {
        ...rest,
        credentials: 'include',
        headers: buildHeaders(),
      });
    } else {
      notifySessionExpired();
    }
  }

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function fetchBackendHealth(): Promise<BackendHealthStatus> {
  const response = await fetch('/api/health', {
    method: 'GET',
    credentials: 'include',
  });
  return (await response.json()) as BackendHealthStatus;
}
