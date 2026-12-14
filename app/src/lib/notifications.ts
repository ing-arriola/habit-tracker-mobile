import {
  AndroidImportance,
  cancelAllScheduledNotificationsAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

import type { Habit } from '@/lib/types';

setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

function expoWeekday(isoWeekday: number): number {
  return isoWeekday === 6 ? 1 : isoWeekday + 2;
}

export async function notificationPermission(): Promise<'granted' | 'denied' | 'undetermined' | 'unsupported'> {
  const current = await getPermissionsAsync();
  if (current.status === 'granted') return 'granted';
  if (current.status === 'denied') return 'denied';
  return 'undetermined';
}

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await setNotificationChannelAsync('ritual', {
    name: 'Habit reminders',
    importance: AndroidImportance.DEFAULT,
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  await ensureAndroidChannel();
  const current = await getPermissionsAsync();
  if (current.status === 'granted') return true;
  const asked = await requestPermissionsAsync();
  return asked.status === 'granted';
}

export async function syncReminders(habits: Habit[]) {
  try {
    const allowed = await notificationPermission();
    if (allowed !== 'granted') return;
    await ensureAndroidChannel();
    await cancelAllScheduledNotificationsAsync();
    for (const habit of habits) {
      if (!habit.reminder_time || habit.archived) continue;
      const [hour, minute] = habit.reminder_time.split(':').map(Number);
      if (hour === undefined || minute === undefined || Number.isNaN(hour) || Number.isNaN(minute)) continue;
      const content = {
        title: 'Ritual',
        body: `${habit.icon}  ${habit.name}`,
      };
      if (habit.schedule === 'daily') {
        await scheduleNotificationAsync({
          content,
          trigger: {
            type: SchedulableTriggerInputTypes.DAILY,
            hour,
            minute,
            channelId: 'ritual',
          },
        });
        continue;
      }
      for (const weekday of habit.weekdays) {
        await scheduleNotificationAsync({
          content,
          trigger: {
            type: SchedulableTriggerInputTypes.WEEKLY,
            weekday: expoWeekday(weekday),
            hour,
            minute,
            channelId: 'ritual',
          },
        });
      }
    }
  } catch {
    // Local notifications are optional. A failure here should not block the app.
  }
}
