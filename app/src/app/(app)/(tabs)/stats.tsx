import { router, type Href } from 'expo-router';
import { Text, View } from 'react-native';

import { WeekChart } from '@/components/Charts';
import { HabitRow } from '@/components/HabitRow';
import { EmptyState, Header, Screen } from '@/components/ui';
import { useTracker } from '@/hooks/useTracker';
import { completionRate, currentStreak, longestStreak, scheduleLabel } from '@/lib/streaks';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';

export default function StatsScreen() {
  const { colors } = useTheme();
  const { today, habitsQuery, checkinsQuery, completedByHabit, refetch } = useTracker();
  const habits = habitsQuery.data ?? [];
  const rows = habits.map((habit) => {
    const completed = completedByHabit.get(habit.id) ?? new Set<string>();
    return {
      habit,
      current: currentStreak(habit.schedule, habit.weekdays, completed, today, habit.created_on),
      longest: longestStreak(habit.schedule, habit.weekdays, completed, today, habit.created_on),
      rate: completionRate(habit.schedule, habit.weekdays, completed, today, habit.created_on),
    };
  });
  const best = rows.reduce((max, row) => Math.max(max, row.longest), 0);
  const average = rows.length === 0 ? 0 : rows.reduce((sum, row) => sum + row.rate, 0) / rows.length;

  return (
    <Screen tabBar refreshing={habitsQuery.isRefetching || checkinsQuery.isRefetching} onRefresh={() => void refetch()}>
      <Header title="Stats" subtitle="This week, and the longer view." />
      {habits.length === 0 ? (
        <EmptyState title="Nothing to chart." body="Add a habit and the week will start to fill in." />
      ) : (
        <>
          <View style={{ backgroundColor: colors.surface, borderRadius: 24, padding: 18, gap: 16 }}>
            <Text style={{ color: colors.muted, fontFamily: font.medium }}>This week</Text>
            <WeekChart today={today} habits={habits} completedByHabit={completedByHabit} />
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Metric label="Best streak" value={String(best)} />
            <Metric label="30-day" value={`${Math.round(average * 100)}%`} />
            <Metric label="Active" value={String(habits.length)} />
          </View>
          <View style={{ gap: 10 }}>
            {rows.map(({ habit, current, rate }) => (
              <HabitRow
                key={habit.id}
                habit={habit}
                detail={`${current} day streak · ${Math.round(rate * 100)}% · ${scheduleLabel(habit.schedule, habit.weekdays)}`}
                onPress={() => router.push(`/habit/${habit.id}` as Href)}
              />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface, borderRadius: 20, padding: 14, gap: 6 }}>
      <Text style={{ color: colors.text, fontFamily: font.display, fontSize: 28 }}>{value}</Text>
      <Text style={{ color: colors.muted, fontFamily: font.medium, fontSize: 12 }}>{label}</Text>
    </View>
  );
}
