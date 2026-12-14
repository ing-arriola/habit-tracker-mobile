import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { light, success } from '@/lib/haptics';
import type { Habit } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { font, withAlpha } from '@/theme/tokens';

export function CheckButton({
  done,
  label,
  onPress,
}: {
  done: boolean;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={animated}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={label}
        hitSlop={10}
        onPress={(event) => {
          event.stopPropagation();
          scale.set(withSequence(withTiming(0.86, { duration: 70 }), withSpring(1, { damping: 14, stiffness: 260 })));
          if (done) light();
          else success();
          onPress();
        }}
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: done ? colors.accent : 'transparent',
          borderWidth: 1.5,
          borderColor: done ? colors.accent : colors.line,
        }}>
        {done ? <Text style={{ color: colors.onAccent, fontFamily: font.bold, fontSize: 16 }}>✓</Text> : null}
      </Pressable>
    </Animated.View>
  );
}

export function HabitRow({
  habit,
  detail,
  done,
  onPress,
  onToggle,
}: {
  habit: Habit;
  detail: string;
  done?: boolean;
  onPress?: () => void;
  onToggle?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        backgroundColor: colors.surface,
        borderRadius: 20,
        padding: 14,
      }}>
      <View
        style={{
          width: 46,
          height: 46,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: withAlpha(habit.color, 0.18),
        }}>
        <Text style={{ fontSize: 22 }}>{habit.icon}</Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: colors.text, fontFamily: font.semibold, fontSize: 16 }}>{habit.name}</Text>
        <Text style={{ color: colors.muted, fontFamily: font.regular, fontSize: 13 }}>{detail}</Text>
      </View>
      {onToggle ? (
        <CheckButton done={Boolean(done)} label={done ? `Undo ${habit.name}` : `Mark ${habit.name} done`} onPress={onToggle} />
      ) : null}
    </Pressable>
  );
}
