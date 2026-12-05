import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  ApiError,
  apiFetch,
  clearMemoryAuthTokens,
  fetchBackendHealth,
  getActiveCsrfToken,
  getMemoryAccessToken,
  refreshAuthSession,
  setMemoryAuthTokens,
  subscribeSessionExpired,
} from '../services/apiClient';
import type {
  AuthSessionResponse,
  AuthUser,
  BackendHealthStatus,
} from '../types/auth';

interface ActionResult {
  ok: boolean;
  error?: string;
  message?: string;
  requiresReauth?: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  healthStatus: BackendHealthStatus | null;
  backendConfigured: boolean;
  login: (email: string, password: string) => Promise<ActionResult>;
  logout: () => Promise<void>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<ActionResult>;
  requestPasswordReset: (email: string) => Promise<ActionResult>;
  refreshUserSession: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isEmbeddedIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [healthStatus, setHealthStatus] = useState<BackendHealthStatus | null>(
    null
  );

  const backendConfigured = Boolean(
    healthStatus?.databaseConfigured && healthStatus?.authConfigured
  );

  useEffect(() => {
    const unsubscribe = subscribeSessionExpired(() => {
      clearMemoryAuthTokens();
      setUser(null);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrapSession() {
      try {
        const health = await fetchBackendHealth();
        if (!active) return;
        setHealthStatus(health);

        if (health.databaseConfigured && health.authConfigured) {
          const refreshed = await refreshAuthSession();
          if (!active) return;
          if (refreshed?.user) {
            setUser(refreshed.user);
          }
        }
      } catch {
        // Backend health unreachable; stay safely unauthenticated on LoginView
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void bootstrapSession();

    return () => {
      active = false;
    };
  }, []);

  const refreshUserSession = useCallback(async (): Promise<boolean> => {
    const refreshed = await refreshAuthSession();
    if (refreshed?.user) {
      setUser(refreshed.user);
      return true;
    }
    setUser(null);
    return false;
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<ActionResult> => {
      try {
        const data = await apiFetch<AuthSessionResponse>('/api/auth/login', {
          method: 'POST',
          skipAuth: true,
          retryOnUnauthorized: false,
          body: JSON.stringify({
            email: email.trim(),
            password,
            preferMemoryRefresh: isEmbeddedIframe(),
          }),
        });

        setMemoryAuthTokens({
          accessToken: data.accessToken,
          csrfToken: data.csrfToken,
          refreshToken: data.refreshToken ?? null,
        });
        setUser(data.user);
        return { ok: true };
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.message
            : 'Unable to sign in right now. Please try again.';
        return { ok: false, error: message };
      }
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    const csrf = getActiveCsrfToken();
    const token = getMemoryAccessToken();
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
    } catch {
      // Proceed with client-side cleanup regardless of network state
    } finally {
      clearMemoryAuthTokens();
      setUser(null);
    }
  }, []);

  const changePassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string
    ): Promise<ActionResult> => {
      try {
        const result = await apiFetch<{
          ok: boolean;
          requiresReauth: boolean;
          message: string;
          accessToken?: string;
          csrfToken?: string;
          refreshToken?: string;
        }>('/api/auth/change-password', {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword }),
        });

        if (result.requiresReauth) {
          clearMemoryAuthTokens();
          setUser(null);
        } else if (result.accessToken) {
          setMemoryAuthTokens({
            accessToken: result.accessToken,
            csrfToken: result.csrfToken,
            refreshToken: result.refreshToken,
          });
        }

        return {
          ok: true,
          message: result.message,
          requiresReauth: result.requiresReauth,
        };
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.message
            : 'Unable to update password right now.';
        return { ok: false, error: message };
      }
    },
    []
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<ActionResult> => {
      try {
        const result = await apiFetch<{ ok: boolean; message: string }>(
          '/api/auth/forgot-password',
          {
            method: 'POST',
            skipAuth: true,
            retryOnUnauthorized: false,
            body: JSON.stringify({ email: email.trim() }),
          }
        );
        return { ok: true, message: result.message };
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.message
            : 'Unable to process password recovery request.';
        return { ok: false, error: message };
      }
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        healthStatus,
        backendConfigured,
        login,
        logout,
        changePassword,
        requestPasswordReset,
        refreshUserSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
