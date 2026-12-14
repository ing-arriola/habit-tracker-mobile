import { Stack } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useActiveHabits } from '@/hooks/useTracker';
import { syncReminders } from '@/lib/notifications';
import { useTheme } from '@/theme/ThemeProvider';

export default function AppLayout() {
  const { colors } = useTheme();
  const habits = useActiveHabits();
  const signature = useRef('');

  useEffect(() => {
    if (!habits.data) return;
    const next = habits.data
      .map((habit) => `${habit.id}:${habit.reminder_time ?? ''}:${habit.schedule}:${habit.weekdays.join(',')}:${habit.archived}`)
      .join('|');
    if (next === signature.current) return;
    signature.current = next;
    void syncReminders(habits.data);
  }, [habits.data]);

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="archived" />
      <Stack.Screen name="habit/new" />
      <Stack.Screen name="habit/[id]" />
    </Stack>
  );
}
