import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { api, ApiError } from '@/lib/api';
import { addDays, HISTORY_DAYS, todayISO } from '@/lib/dates';
import type { CheckIn, Habit } from '@/lib/types';

export function historyBounds(today = todayISO()) {
  return { from: addDays(today, -HISTORY_DAYS), to: today };
}

export function useActiveHabits() {
  return useQuery({
    queryKey: ['habits', 'active'],
    queryFn: () => api.listHabits(false),
  });
}

export function useArchivedHabits() {
  return useQuery({
    queryKey: ['habits', 'archived'],
    queryFn: () => api.listHabits(true),
  });
}

export function useCheckins(from: string, to: string) {
  return useQuery({
    queryKey: ['checkins', from, to],
    queryFn: () => api.listCheckins(from, to),
  });
}

export function useTracker() {
  const today = todayISO();
  const range = historyBounds(today);
  const habitsQuery = useActiveHabits();
  const checkinsQuery = useCheckins(range.from, range.to);
  const completedByHabit = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const checkin of checkinsQuery.data?.checkins ?? []) {
      const set = map.get(checkin.habit_id) ?? new Set<string>();
      set.add(checkin.day);
      map.set(checkin.habit_id, set);
    }
    return map;
  }, [checkinsQuery.data]);

  return {
    today,
    range,
    habitsQuery,
    checkinsQuery,
    completedByHabit,
    refetch: async () => {
      await Promise.all([habitsQuery.refetch(), checkinsQuery.refetch()]);
    },
  };
}

export function useToggleCheckin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ habitId, day }: { habitId: string; day: string }) => api.toggleCheckin(habitId, day),
    onMutate: async ({ habitId, day }) => {
      await queryClient.cancelQueries({ queryKey: ['checkins'] });
      const previous = queryClient.getQueriesData<{ checkins: CheckIn[] }>({ queryKey: ['checkins'] });
      queryClient.setQueriesData<{ checkins: CheckIn[] }>({ queryKey: ['checkins'] }, (current) => {
        if (!current) return current;
        const exists = current.checkins.some((item) => item.habit_id === habitId && item.day === day);
        return {
          checkins: exists
            ? current.checkins.filter((item) => !(item.habit_id === habitId && item.day === day))
            : [...current.checkins, { habit_id: habitId, day }],
        };
      });
      return { previous };
    },
    onError: (_error, _vars, context) => {
      context?.previous.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['checkins'] });
    },
  });
}

export function useArchiveHabit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.archiveHabit(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['habits'] });
      const previous = queryClient.getQueriesData<Habit[]>({ queryKey: ['habits'] });
      queryClient.setQueryData<Habit[]>(['habits', 'active'], (current) =>
        current?.filter((habit) => habit.id !== id),
      );
      return { previous };
    },
    onError: (_error, _id, context) => {
      context?.previous.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['habits'] });
    },
  });
}

export function useRestoreHabit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.restoreHabit(id),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['habits'] });
    },
  });
}

export function mutationMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return 'Something went wrong.';
}
