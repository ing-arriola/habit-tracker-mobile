import { Heatmap } from '@/components/Charts';
import { Header, Screen } from '@/components/ui';
import { useToggleCheckin, useTracker } from '@/hooks/useTracker';

export default function CalendarScreen() {
  const { today, habitsQuery, checkinsQuery, completedByHabit, refetch } = useTracker();
  const toggle = useToggleCheckin();
  return (
    <Screen tabBar refreshing={habitsQuery.isRefetching || checkinsQuery.isRefetching} onRefresh={() => void refetch()}>
      <Header title="Month" subtitle="A quiet map of the days you kept." />
      <Heatmap
        today={today}
        habits={habitsQuery.data ?? []}
        completedByHabit={completedByHabit}
        onToggle={(habit, day) => toggle.mutate({ habitId: habit.id, day })}
      />
    </Screen>
  );
}
