import * as SecureStore from 'expo-secure-store';

import type { User } from '@/lib/types';

const TOKEN_KEY = 'ritual.token';
const USER_KEY = 'ritual.user';

export type StoredSession = {
  token: string;
  user: User;
};

export async function loadSession(): Promise<StoredSession | null> {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  const raw = await SecureStore.getItemAsync(USER_KEY);
  if (!token || !raw) return null;
  try {
    return { token, user: JSON.parse(raw) as User };
  } catch {
    return null;
  }
}

export async function saveSession(token: string, user: User) {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
}

export async function clearSession() {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(USER_KEY);
}
