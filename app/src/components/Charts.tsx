import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { addDays, longDate, monthLabel, monthMatrix, parseISODate, weekdayIndex } from '@/lib/dates';
import { isScheduled } from '@/lib/streaks';
import type { Habit } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { font, withAlpha } from '@/theme/tokens';

const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function WeekChart({
  today,
  habits,
  completedByHabit,
}: {
  today: string;
  habits: Habit[];
  completedByHabit: Map<string, Set<string>>;
}) {
  const { colors } = useTheme();
  const mondayOffset = weekdayIndex(today);
  const monday = addDays(today, -mondayOffset);
  const days = Array.from({ length: 7 }, (_, index) => addDays(monday, index));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 148 }}>
      {days.map((day) => {
        let scheduled = 0;
        let completed = 0;
        for (const habit of habits) {
          if (day < habit.created_on) continue;
          if (!isScheduled(habit.schedule, habit.weekdays, day)) continue;
          scheduled += 1;
          if (completedByHabit.get(habit.id)?.has(day)) completed += 1;
        }
        const ratio = scheduled === 0 ? 0 : completed / scheduled;
        const isToday = day === today;
        const future = day > today;
        return (
          <View key={day} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
            <View style={{ height: 108, width: '100%', justifyContent: 'flex-end' }}>
              <View
                style={{
                  width: '100%',
                  height: scheduled === 0 ? 4 : Math.max(8, ratio * 108),
                  borderRadius: 8,
                  backgroundColor: future ? 'transparent' : ratio === 0 ? colors.surface2 : colors.accent,
                  borderWidth: future ? 1 : 0,
                  borderColor: colors.line,
                  opacity: future ? 0.7 : ratio > 0 && ratio < 1 ? 0.55 : 1,
                }}
              />
            </View>
            <Text
              style={{
                color: isToday ? colors.text : colors.faint,
                fontFamily: isToday ? font.semibold : font.medium,
                fontSize: 12,
              }}>
              {WEEK[weekdayIndex(day)]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function Heatmap({
  today,
  habits,
  completedByHabit,
  onToggle,
}: {
  today: string;
  habits: Habit[];
  completedByHabit: Map<string, Set<string>>;
  onToggle: (habit: Habit, day: string) => void;
}) {
  const { colors } = useTheme();
  const initial = parseISODate(today);
  const [cursor, setCursor] = useState({ year: initial.getFullYear(), month: initial.getMonth() });
  const [selected, setSelected] = useState(today);
  const [width, setWidth] = useState(0);
  const weeks = monthMatrix(cursor.year, cursor.month);
  const cell = width > 0 ? Math.floor((width - 6 * 6) / 7) : 36;
  const earliest = addDays(today, -370);
  const prevMonth = cursor.month === 0 ? { year: cursor.year - 1, month: 11 } : { year: cursor.year, month: cursor.month - 1 };
  const nextMonth = cursor.month === 11 ? { year: cursor.year + 1, month: 0 } : { year: cursor.year, month: cursor.month + 1 };
  const canPrev = `${prevMonth.year}-${String(prevMonth.month + 1).padStart(2, '0')}-28` >= earliest.slice(0, 7);
  const canNext = nextMonth.year < initial.getFullYear() || (nextMonth.year === initial.getFullYear() && nextMonth.month <= initial.getMonth());

  const tone = (day: string) => {
    if (day > today) return 'future' as const;
    let scheduled = 0;
    let completed = 0;
    for (const habit of habits) {
      if (day < habit.created_on) continue;
      if (!isScheduled(habit.schedule, habit.weekdays, day)) continue;
      scheduled += 1;
      if (completedByHabit.get(habit.id)?.has(day)) completed += 1;
    }
    if (scheduled === 0) return 'empty' as const;
    if (completed === 0) return 'miss' as const;
    if (completed === scheduled) return 'full' as const;
    return 'partial' as const;
  };

  const selectedHabits = habits.filter(
    (habit) => selected >= habit.created_on && isScheduled(habit.schedule, habit.weekdays, selected),
  );

  return (
    <View style={{ gap: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: colors.text, fontFamily: font.display, fontSize: 28 }}>{monthLabel(cursor.year, cursor.month)}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <MonthButton label="Previous month" glyph="←" disabled={!canPrev} onPress={() => setCursor(prevMonth)} />
          <MonthButton label="Next month" glyph="→" disabled={!canNext} onPress={() => setCursor(nextMonth)} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {WEEK.map((label, index) => (
          <Text key={`${label}-${index}`} style={{ width: cell, textAlign: 'center', color: colors.faint, fontFamily: font.medium, fontSize: 12 }}>
            {label}
          </Text>
        ))}
      </View>
      <View style={{ gap: 6 }}>
        {weeks.map((week, weekIndex) => (
          <View key={weekIndex} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {week.map((day, dayIndex) => {
              if (!day) return <View key={`empty-${weekIndex}-${dayIndex}`} style={{ width: cell, height: cell }} />;
              const kind = tone(day);
              const background =
                kind === 'full' ? colors.accent : kind === 'partial' ? withAlpha(colors.accent, 0.45) : kind === 'miss' ? colors.surface2 : 'transparent';
              const dayNumber = Number(day.slice(-2));
              return (
                <Pressable
                  key={day}
                  accessibilityLabel={longDate(day)}
                  onPress={() => setSelected(day)}
                  style={{
                    width: cell,
                    height: cell,
                    borderRadius: 10,
                    backgroundColor: background,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: selected === day ? 1.5 : kind === 'empty' || kind === 'future' ? 1 : 0,
                    borderColor: selected === day ? colors.text : colors.line,
                  }}>
                  <Text
                    style={{
                      color: kind === 'full' ? colors.onAccent : kind === 'future' ? colors.faint : colors.text,
                      fontFamily: font.semibold,
                      fontSize: 12,
                    }}>
                    {dayNumber}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <View style={{ gap: 10 }}>
        <Text style={{ color: colors.muted, fontFamily: font.medium, fontSize: 13 }}>{longDate(selected)}</Text>
        {selectedHabits.length === 0 ? (
          <Text style={{ color: colors.faint, fontFamily: font.regular, fontSize: 15 }}>Nothing scheduled.</Text>
        ) : (
          selectedHabits.map((habit) => {
            const done = completedByHabit.get(habit.id)?.has(selected) ?? false;
            const locked = selected > today;
            return (
              <Pressable
                key={habit.id}
                disabled={locked}
                onPress={() => onToggle(habit, selected)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 }}>
                <Text style={{ fontSize: 18 }}>{habit.icon}</Text>
                <Text style={{ flex: 1, color: colors.text, fontFamily: font.medium }}>{habit.name}</Text>
                <Text style={{ color: done ? colors.text : colors.faint, fontFamily: font.semibold, fontSize: 13 }}>
                  {locked ? 'Ahead' : done ? 'Kept' : 'Open'}
                </Text>
              </Pressable>
            );
          })
        )}
      </View>
    </View>
  );
}

function MonthButton({
  label,
  glyph,
  disabled,
  onPress,
}: {
  label: string;
  glyph: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={{
        width: 40,
        height: 40,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface,
        opacity: disabled ? 0.35 : 1,
      }}>
      <Text style={{ color: colors.text, fontSize: 18 }}>{glyph}</Text>
    </Pressable>
  );
}
