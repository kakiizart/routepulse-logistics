'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  /** Raw JWT access token — forward as `Authorization: Bearer <token>`. */
  token: string | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
  /** Session from the server component (SSR initial state). */
  initialSession: Session | null;
}

const NO_OP_SIGN_OUT = () => Promise.resolve();

export function AuthProvider({ children, initialSession }: AuthProviderProps) {
  const [session, setSession] = useState<Session | null>(initialSession);

  // createClient() returns null when Supabase env vars are not set.
  // In that case we skip the auth-state subscription and surface a no-op context.
  const supabase = createClient();

  useEffect(() => {
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => subscription.unsubscribe();
    // supabase reference is stable for the lifetime of the component
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signOut = supabase
    ? () => supabase.auth.signOut().then(() => undefined)
    : NO_OP_SIGN_OUT;

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        token: session?.access_token ?? null,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be called inside <AuthProvider>');
  return ctx;
}
