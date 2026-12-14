import type { Habit } from '@/lib/types';

export async function notificationPermission(): Promise<'granted' | 'denied' | 'undetermined' | 'unsupported'> {
  return 'unsupported';
}

export async function requestNotificationPermission(): Promise<boolean> {
  return false;
}

export async function syncReminders(_habits: Habit[]) {}
