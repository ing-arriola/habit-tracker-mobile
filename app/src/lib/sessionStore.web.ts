import type { User } from '@/lib/types';

const TOKEN_KEY = 'ritual.token';
const USER_KEY = 'ritual.user';

export type StoredSession = {
  token: string;
  user: User;
};

export async function loadSession(): Promise<StoredSession | null> {
  const token = globalThis.localStorage?.getItem(TOKEN_KEY) ?? null;
  const raw = globalThis.localStorage?.getItem(USER_KEY) ?? null;
  if (!token || !raw) return null;
  try {
    return { token, user: JSON.parse(raw) as User };
  } catch {
    return null;
  }
}

export async function saveSession(token: string, user: User) {
  globalThis.localStorage?.setItem(TOKEN_KEY, token);
  globalThis.localStorage?.setItem(USER_KEY, JSON.stringify(user));
}

export async function clearSession() {
  globalThis.localStorage?.removeItem(TOKEN_KEY);
  globalThis.localStorage?.removeItem(USER_KEY);
}
