import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, ApiError, setMemoryToken } from '@/lib/api';
import { clearSession, loadSession, saveSession } from '@/lib/sessionStore';
import { todayISO } from '@/lib/dates';
import type { User } from '@/lib/types';
import { queryClient } from '@/query/client';

type AuthValue = {
  ready: boolean;
  user: User | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  tryDemo: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const session = await loadSession();
      if (!active) return;
      if (!session) {
        setReady(true);
        return;
      }
      setMemoryToken(session.token);
      setUser(session.user);
      setReady(true);
      try {
        const me = await api.me();
        if (!active) return;
        setUser(me);
        await saveSession(session.token, me);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          setMemoryToken(null);
          setUser(null);
          await clearSession();
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const adopt = useCallback(async (token: string, next: User) => {
    queryClient.clear();
    setMemoryToken(token);
    await saveSession(token, next);
    setUser(next);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      ready,
      user,
      signIn: async (email, password) => {
        const session = await api.login({ email, password });
        await adopt(session.access_token, session.user);
      },
      signUp: async (name, email, password) => {
        const session = await api.register({ name, email, password });
        await adopt(session.access_token, session.user);
      },
      tryDemo: async () => {
        const session = await api.demo(todayISO());
        await adopt(session.access_token, session.user);
      },
      signOut: async () => {
        queryClient.clear();
        setMemoryToken(null);
        setUser(null);
        await clearSession();
      },
    }),
    [ready, user, adopt],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider');
  return value;
}
