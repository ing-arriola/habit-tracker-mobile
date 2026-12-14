import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Button, EmptyState, Screen } from '@/components/ui';
import { useArchivedHabits, useRestoreHabit } from '@/hooks/useTracker';
import { scheduleLabel } from '@/lib/streaks';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';

export default function ArchivedScreen() {
  const { colors } = useTheme();
  const habits = useArchivedHabits();
  const restore = useRestoreHabit();
  const items = habits.data ?? [];
  return (
    <Screen bottomInset>
      <Pressable onPress={() => router.back()}>
        <Text style={{ color: colors.muted, fontFamily: font.medium }}>Back</Text>
      </Pressable>
      <Text style={{ color: colors.text, fontFamily: font.display, fontSize: 40 }}>Archived</Text>
      {items.length === 0 ? (
        <EmptyState title="None yet." body="Archived habits stay out of today until you restore them." />
      ) : (
        items.map((habit) => (
          <View key={habit.id} style={{ backgroundColor: colors.surface, borderRadius: 18, padding: 16, gap: 12 }}>
            <Text style={{ color: colors.text, fontFamily: font.semibold, fontSize: 16 }}>
              {habit.icon}  {habit.name}
            </Text>
            <Text style={{ color: colors.muted, fontFamily: font.regular }}>{scheduleLabel(habit.schedule, habit.weekdays)}</Text>
            <Button label="Restore" variant="secondary" loading={restore.isPending} onPress={() => restore.mutate(habit.id)} />
          </View>
        ))
      )}
    </Screen>
  );
}
