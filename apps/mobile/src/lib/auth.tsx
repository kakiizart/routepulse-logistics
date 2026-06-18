/**
 * Auth context for the Expo driver app.
 *
 * Wraps Supabase Auth with:
 *  - Session restoration from expo-secure-store on mount
 *  - Automatic token refresh via supabase.auth.onAuthStateChange
 *  - Role + driverId resolution via GET /api/v1/auth/me after login
 *  - Dev-bypass mode (supabase === null) that skips the login gate entirely
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { API_BASE_URL, API_TIMEOUT_MS, AUTH_ENABLED } from './config';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type UserRole = 'driver' | 'dispatcher' | 'admin';

interface PrincipalOut {
  user_id: string;
  org_id: string | null;
  role: string;
  driver_id: string | null;
}

interface AuthState {
  /** Authenticated user, or null when signed out / loading. */
  user: { id: string; email: string } | null;
  /** Role resolved from GET /api/v1/auth/me; null until resolved. */
  role: UserRole | null;
  /** Driver record id from the backend (null for dispatchers / admins). */
  driverId: string | null;
  orgId: string | null;
  /** Supabase JWT for forwarding to the FastAPI backend. */
  accessToken: string | null;
  /** True while the session is being restored from SecureStore. */
  loading: boolean;
  /** Non-null when principal resolution failed (API unreachable etc.). */
  error: string | null;
}

interface AuthActions {
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

type AuthContextValue = AuthState & AuthActions;

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const AuthContext = createContext<AuthContextValue>({
  user: null,
  role: null,
  driverId: null,
  orgId: null,
  accessToken: null,
  loading: true,
  error: null,
  signIn: async () => ({ error: 'AuthProvider not mounted' }),
  signOut: async () => undefined,
});

// ---------------------------------------------------------------------------
// Principal resolution
// ---------------------------------------------------------------------------

async function fetchPrincipal(token: string): Promise<PrincipalOut | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!res.ok) return null;
      return (await res.json()) as PrincipalOut;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    role: null,
    driverId: null,
    orgId: null,
    accessToken: null,
    loading: true,
    error: null,
  });

  const applySession = useCallback(async (session: Session | null) => {
    if (!session) {
      setState({
        user: null,
        role: null,
        driverId: null,
        orgId: null,
        accessToken: null,
        loading: false,
        error: null,
      });
      return;
    }

    const token = session.access_token;
    const principal = await fetchPrincipal(token);

    setState({
      user: { id: session.user.id, email: session.user.email ?? '' },
      role: (principal?.role as UserRole) ?? null,
      driverId: principal?.driver_id ?? null,
      orgId: principal?.org_id ?? null,
      accessToken: token,
      loading: false,
      error: principal
        ? null
        : 'Could not resolve your account role. Check that the API is reachable.',
    });
  }, []);

  useEffect(() => {
    if (!supabase) {
      // Dev bypass (AUTH_ENABLED=false or missing env vars): skip login gate.
      setState({
        user: null,
        role: 'driver',
        driverId: null,
        orgId: null,
        accessToken: null,
        loading: false,
        error: null,
      });
      return;
    }

    // Restore existing session from SecureStore.
    supabase.auth.getSession().then(({ data: { session } }) => {
      void applySession(session);
    });

    // Keep state in sync on token refresh, logout, etc.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void applySession(session);
    });

    return () => subscription.unsubscribe();
  }, [applySession]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: null }; // dev bypass: always succeed
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    // State reset happens via onAuthStateChange → applySession(null).
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, signIn, signOut }),
    [state, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

// Re-export so callers can check the flag without importing config directly.
export { AUTH_ENABLED };
