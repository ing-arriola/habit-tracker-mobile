import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { Button, Screen, TextField } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { light } from '@/lib/haptics';
import { requestNotificationPermission } from '@/lib/notifications';
import type { Habit, HabitInput } from '@/lib/types';
import { queryClient } from '@/query/client';
import { useTheme } from '@/theme/ThemeProvider';
import { font, HABIT_COLORS, HABIT_ICONS, WEEKDAY_LABELS } from '@/theme/tokens';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function HabitForm({
  habit,
  onArchive,
  archiving = false,
}: {
  habit?: Habit;
  onArchive?: () => void;
  archiving?: boolean;
}) {
  const { colors } = useTheme();
  const [name, setName] = useState(habit?.name ?? '');
  const [icon, setIcon] = useState(habit?.icon ?? '📚');
  const [color, setColor] = useState(habit?.color ?? HABIT_COLORS[0]);
  const [schedule, setSchedule] = useState<'daily' | 'custom'>(habit?.schedule ?? 'daily');
  const [weekdays, setWeekdays] = useState<number[]>(habit?.weekdays ?? [0, 1, 2, 3, 4]);
  const [reminder, setReminder] = useState(habit?.reminder_time ?? '');
  const [remindersOn, setRemindersOn] = useState(Boolean(habit?.reminder_time));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);

  const toggleDay = (day: number) => {
    light();
    setSchedule('custom');
    setWeekdays((current) => {
      const next = current.includes(day) ? current.filter((item) => item !== day) : [...current, day].sort();
      return next;
    });
  };

  const save = async () => {
    const cleaned = name.trim();
    if (!cleaned) {
      setError('Give the habit a name.');
      return;
    }
    if (schedule === 'custom' && weekdays.length === 0) {
      setError('Choose at least one day.');
      return;
    }
    if (remindersOn && !TIME.test(reminder)) {
      setError('Use a time like 07:30.');
      return;
    }
    if (remindersOn && Platform.OS !== 'web') {
      const allowed = await requestNotificationPermission();
      if (!allowed) {
        setError('Notifications are off for Ritual. The time will still be saved.');
      }
    }
    const body: HabitInput = {
      name: cleaned,
      icon,
      color,
      schedule,
      weekdays: schedule === 'daily' ? [] : weekdays,
      reminder_time: remindersOn ? reminder : null,
    };
    setSaving(true);
    try {
      if (habit) await api.updateHabit(habit.id, body);
      else await api.createHabit(body);
      await queryClient.invalidateQueries({ queryKey: ['habits'] });
      light();
      router.back();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save that habit.');
      setSaving(false);
    }
  };

  return (
    <Screen bottomInset>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Pressable accessibilityRole="button" onPress={() => router.back()}>
          <Text style={{ color: colors.muted, fontFamily: font.medium, fontSize: 16 }}>Close</Text>
        </Pressable>
        <Text style={{ color: colors.text, fontFamily: font.semibold, fontSize: 16 }}>{habit ? 'Edit habit' : 'New habit'}</Text>
        <View style={{ width: 48 }} />
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          backgroundColor: colors.surface,
          borderRadius: 22,
          padding: 16,
        }}>
        <View style={{ width: 52, height: 52, borderRadius: 18, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 26 }}>{icon}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontFamily: font.semibold, fontSize: 18 }}>{name.trim() || 'Untitled'}</Text>
          <Text style={{ color: colors.muted, fontFamily: font.regular, fontSize: 13 }}>
            {schedule === 'daily' ? 'Every day' : 'Selected days'}
            {remindersOn && reminder ? ` · ${reminder}` : ''}
          </Text>
        </View>
      </View>

      <TextField label="Name" value={name} onChangeText={setName} placeholder="Read" maxLength={40} />

      <View style={{ gap: 8 }}>
        <Text style={{ color: colors.muted, fontFamily: font.medium, fontSize: 13 }}>Icon</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {HABIT_ICONS.map((item) => (
            <Pressable
              key={item}
              accessibilityLabel={item}
              onPress={() => {
                light();
                setIcon(item);
              }}
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: item === icon ? colors.surface2 : colors.surface,
                borderWidth: item === icon ? 1.5 : 0,
                borderColor: colors.accent,
              }}>
              <Text style={{ fontSize: 20 }}>{item}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={{ color: colors.muted, fontFamily: font.medium, fontSize: 13 }}>Color</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {HABIT_COLORS.map((item) => (
            <Pressable
              key={item}
              accessibilityLabel={item}
              onPress={() => setColor(item)}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: item,
                borderWidth: item === color ? 2 : 0,
                borderColor: colors.text,
              }}
            />
          ))}
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={{ color: colors.muted, fontFamily: font.medium, fontSize: 13 }}>Schedule</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['daily', 'custom'] as const).map((item) => (
            <Pressable
              key={item}
              onPress={() => setSchedule(item)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderRadius: 999,
                backgroundColor: schedule === item ? colors.accent : colors.surface,
              }}>
              <Text style={{ color: schedule === item ? colors.onAccent : colors.text, fontFamily: font.semibold }}>
                {item === 'daily' ? 'Every day' : 'Specific days'}
              </Text>
            </Pressable>
          ))}
        </View>
        {schedule === 'custom' ? (
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {WEEKDAY_LABELS.map((label, index) => {
              const selected = weekdays.includes(index);
              return (
                <Pressable
                  key={label}
                  onPress={() => toggleDay(index)}
                  style={{
                    flex: 1,
                    minHeight: 40,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: selected ? colors.accent : colors.surface,
                  }}>
                  <Text style={{ color: selected ? colors.onAccent : colors.text, fontFamily: font.semibold, fontSize: 12 }}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>

      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: colors.muted, fontFamily: font.medium, fontSize: 13 }}>Reminder</Text>
          <Pressable
            onPress={() => {
              setRemindersOn((current) => !current);
              if (!reminder) setReminder('07:30');
            }}>
            <Text style={{ color: colors.text, fontFamily: font.semibold }}>{remindersOn ? 'On' : 'Off'}</Text>
          </Pressable>
        </View>
        {remindersOn ? (
          <>
            <TextField
              label="Time"
              value={reminder}
              onChangeText={setReminder}
              placeholder="07:30"
              autoCapitalize="none"
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {['07:00', '12:30', '21:00'].map((preset) => (
                <Pressable key={preset} onPress={() => setReminder(preset)} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.surface }}>
                  <Text style={{ color: colors.text, fontFamily: font.medium }}>{preset}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={{ color: colors.faint, fontFamily: font.regular, fontSize: 13, lineHeight: 18 }}>
              {Platform.OS === 'web'
                ? 'The time is saved with the habit. The notification itself is scheduled on your phone.'
                : 'A local notification on this device. Nothing is sent to a push server.'}
            </Text>
          </>
        ) : null}
      </View>

      {error ? <Text style={{ color: colors.danger, fontFamily: font.medium }}>{error}</Text> : null}
      <Button label={habit ? 'Save changes' : 'Add habit'} onPress={() => void save()} loading={saving} />
      {onArchive ? (
        <Button
          label={confirmArchive ? 'Archive it' : 'Archive habit'}
          variant={confirmArchive ? 'danger' : 'ghost'}
          loading={archiving}
          onPress={() => {
            if (!confirmArchive) {
              setConfirmArchive(true);
              return;
            }
            onArchive();
          }}
        />
      ) : null}
    </Screen>
  );
}
