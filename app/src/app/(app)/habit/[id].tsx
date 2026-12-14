import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Text } from 'react-native';

import { HabitForm } from '@/components/HabitForm';
import { Screen } from '@/components/ui';
import { useArchiveHabit } from '@/hooks/useTracker';
import { api } from '@/lib/api';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';

export default function EditHabitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const archive = useArchiveHabit();
  const habit = useQuery({
    queryKey: ['habit', id],
    queryFn: () => api.getHabit(id),
    enabled: Boolean(id),
  });

  if (!id || habit.isError) {
    return (
      <Screen bottomInset>
        <Text style={{ color: colors.text, fontFamily: font.display, fontSize: 36 }}>Missing habit</Text>
      </Screen>
    );
  }
  if (!habit.data) {
    return (
      <Screen bottomInset>
        <Text style={{ color: colors.muted, fontFamily: font.medium }}>Loading</Text>
      </Screen>
    );
  }
  return (
    <HabitForm
      habit={habit.data}
      archiving={archive.isPending}
      onArchive={() => {
        archive.mutate(id, { onSuccess: () => router.back() });
      }}
    />
  );
}
