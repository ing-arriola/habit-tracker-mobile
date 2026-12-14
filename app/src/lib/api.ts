import { todayISO } from '@/lib/dates';
import { reportReachable } from '@/lib/reachability';
import type { AuthResponse, CheckIn, Habit, HabitInput, User } from '@/lib/types';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');

let memoryToken: string | null = null;

export function setMemoryToken(token: string | null) {
  memoryToken = token;
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function errorMessage(body: unknown): string {
  if (!body || typeof body !== 'object' || !('detail' in body)) return 'Something went wrong';
  const detail = (body as { detail: unknown }).detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    const first = detail[0] as { msg?: string } | undefined;
    if (first?.msg) return first.msg.replace(/^Value error,\s*/, '');
  }
  return 'Something went wrong';
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_URL) {
    throw new ApiError(0, 'This build has no API URL. Set EXPO_PUBLIC_API_URL and rebuild.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  let response: Response;
  try {
    const headers = new Headers(init.headers);
    headers.set('Accept', 'application/json');
    headers.set('X-Client-Date', todayISO());
    if (init.body) headers.set('Content-Type', 'application/json');
    if (memoryToken) headers.set('Authorization', `Bearer ${memoryToken}`);
    response = await fetch(`${API_URL}${path}`, { ...init, headers, signal: controller.signal });
  } catch {
    reportReachable(false);
    throw new ApiError(0, 'The server could not be reached.');
  } finally {
    clearTimeout(timer);
  }

  reportReachable(true);
  if (response.status === 204) return undefined as T;
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, errorMessage(body));
  return body as T;
}

export async function pingHealth(): Promise<boolean> {
  if (!API_URL) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`${API_URL}/health`, { signal: controller.signal });
    const ok = response.ok;
    reportReachable(ok);
    return ok;
  } catch {
    reportReachable(false);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  register: (body: { email: string; password: string; name: string }) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  demo: (today: string) =>
    request<AuthResponse>('/auth/demo', { method: 'POST', body: JSON.stringify({ today }) }),
  me: () => request<User>('/auth/me'),
  listHabits: (archived = false) => request<Habit[]>(`/habits?archived=${archived ? 'true' : 'false'}`),
  getHabit: (id: string) => request<Habit>(`/habits/${id}`),
  createHabit: (body: HabitInput) =>
    request<Habit>('/habits', { method: 'POST', body: JSON.stringify(body) }),
  updateHabit: (id: string, body: HabitInput) =>
    request<Habit>(`/habits/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  archiveHabit: (id: string) => request<Habit>(`/habits/${id}/archive`, { method: 'POST' }),
  restoreHabit: (id: string) => request<Habit>(`/habits/${id}/restore`, { method: 'POST' }),
  listCheckins: (from: string, to: string) =>
    request<{ checkins: CheckIn[] }>(`/checkins?from=${from}&to=${to}`),
  toggleCheckin: (habitId: string, day: string) =>
    request<{ habit_id: string; day: string; completed: boolean }>('/checkins/toggle', {
      method: 'POST',
      body: JSON.stringify({ habit_id: habitId, day }),
    }),
};
