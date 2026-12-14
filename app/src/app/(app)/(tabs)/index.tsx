import { router, type Href } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useAuth } from '@/auth/AuthProvider';
import { HabitRow } from '@/components/HabitRow';
import { Button, EmptyState, Header, ProgressBar, Screen } from '@/components/ui';
import { useToggleCheckin, useTracker } from '@/hooks/useTracker';
import { greeting, longDate } from '@/lib/dates';
import { currentStreak, isScheduled, scheduleLabel } from '@/lib/streaks';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';

export default function TodayScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { today, habitsQuery, checkinsQuery, completedByHabit, refetch } = useTracker();
  const toggle = useToggleCheckin();
  const habits = habitsQuery.data ?? [];
  const scheduled = habits.filter((habit) => isScheduled(habit.schedule, habit.weekdays, today));
  const resting = habits.filter((habit) => !isScheduled(habit.schedule, habit.weekdays, today));
  const doneCount = scheduled.filter((habit) => completedByHabit.get(habit.id)?.has(today)).length;
  const first = user?.name.split(' ')[0] ?? '';
  const loading = habitsQuery.isPending || checkinsQuery.isPending;

  return (
    <Screen
      tabBar
      refreshing={habitsQuery.isRefetching || checkinsQuery.isRefetching}
      onRefresh={() => void refetch()}>
      <Header
        eyebrow={`${greeting()}${first ? `, ${first}` : ''}`}
        title={longDate(today)}
        action={
          <Pressable
            accessibilityLabel="Add a habit"
            onPress={() => router.push('/habit/new' as Href)}
            style={{
              width: 44,
              height: 44,
              borderRadius: 16,
              backgroundColor: colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Text style={{ color: colors.onAccent, fontFamily: font.bold, fontSize: 24, marginTop: -2 }}>+</Text>
          </Pressable>
        }
      />
      {user?.is_demo ? (
        <Text style={{ color: colors.faint, fontFamily: font.medium, fontSize: 13 }}>Demo workspace · just for you</Text>
      ) : null}

      {loading && habits.length === 0 ? (
        <View style={{ gap: 10 }}>
          {[0, 1, 2].map((item) => (
            <View key={item} style={{ height: 74, borderRadius: 20, backgroundColor: colors.surface }} />
          ))}
        </View>
      ) : null}

      {!loading && habits.length === 0 ? (
        <EmptyState
          title="Begin."
          body="One small promise is enough. Add a habit you can keep on an ordinary day."
          action={<Button label="Add a habit" onPress={() => router.push('/habit/new' as Href)} />}
        />
      ) : null}

      {scheduled.length > 0 ? (
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: colors.text, fontFamily: font.semibold }}>
              {doneCount} of {scheduled.length} kept
            </Text>
            <Text style={{ color: colors.muted, fontFamily: font.medium }}>Today</Text>
          </View>
          <ProgressBar value={scheduled.length === 0 ? 0 : doneCount / scheduled.length} />
          {scheduled.map((habit, index) => {
            const completed = completedByHabit.get(habit.id) ?? new Set<string>();
            const streak = currentStreak(habit.schedule, habit.weekdays, completed, today, habit.created_on);
            const done = completed.has(today);
            return (
              <Animated.View key={habit.id} entering={FadeInDown.delay(index * 40).duration(320)}>
                <HabitRow
                  habit={habit}
                  done={done}
                  detail={streakLabel(streak, done)}
                  onPress={() => router.push(`/habit/${habit.id}` as Href)}
                  onToggle={() => toggle.mutate({ habitId: habit.id, day: today })}
                />
              </Animated.View>
            );
          })}
        </View>
      ) : habits.length > 0 ? (
        <EmptyState title="A clear day." body="Nothing is scheduled today. The ones below can wait." />
      ) : null}

      {toggle.isError ? (
        <Text style={{ color: colors.danger, fontFamily: font.medium }}>That check-in did not sync. It was put back.</Text>
      ) : null}

      {resting.length > 0 ? (
        <View style={{ gap: 10 }}>
          <Text style={{ color: colors.faint, fontFamily: font.medium, fontSize: 13 }}>Not today</Text>
          {resting.map((habit) => (
            <HabitRow
              key={habit.id}
              habit={habit}
              detail={scheduleLabel(habit.schedule, habit.weekdays)}
              onPress={() => router.push(`/habit/${habit.id}` as Href)}
            />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

function streakLabel(streak: number, done: boolean): string {
  if (done && streak > 0) return streak === 1 ? '1 day · kept today' : `${streak} days · kept today`;
  if (streak > 0) return streak === 1 ? '1 day streak' : `${streak} day streak`;
  return 'Start the streak';
}
