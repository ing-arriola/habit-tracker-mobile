import { type ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';

export function Screen({
  children,
  scroll = true,
  refreshing = false,
  onRefresh,
  bottomInset = false,
  tabBar = false,
}: {
  children: ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  bottomInset?: boolean;
  tabBar?: boolean;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const paddingBottom = tabBar ? 72 + Math.max(insets.bottom, 8) : (bottomInset ? insets.bottom : 0) + 28;
  const contentStyle = {
    paddingHorizontal: 22,
    paddingTop: insets.top + 12,
    paddingBottom,
    gap: 18,
  };
  if (!scroll) {
    return <View style={[styles.flex, { backgroundColor: colors.bg }, contentStyle]}>{children}</View>;
  }
  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.bg }]}
      contentContainerStyle={contentStyle}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
        ) : undefined
      }>
      {children}
    </ScrollView>
  );
}

export function Header({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.header}>
      <View style={styles.flex}>
        {eyebrow ? (
          <Text style={[styles.eyebrow, { color: colors.muted, fontFamily: font.medium }]}>{eyebrow}</Text>
        ) : null}
        <Text style={[styles.title, { color: colors.text, fontFamily: font.display }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.muted, fontFamily: font.regular }]}>{subtitle}</Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
}) {
  const { colors } = useTheme();
  const background =
    variant === 'primary' ? colors.accent : variant === 'secondary' ? colors.surface : 'transparent';
  const textColor = variant === 'primary' ? colors.onAccent : variant === 'danger' ? colors.danger : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: background,
          borderColor: variant === 'secondary' ? colors.line : 'transparent',
          borderWidth: variant === 'secondary' ? 1 : 0,
          opacity: disabled ? 0.45 : pressed ? 0.82 : 1,
        },
      ]}>
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={{ color: textColor, fontFamily: font.semibold, fontSize: 16 }}>{label}</Text>
      )}
    </Pressable>
  );
}

export function TextField({
  label,
  trailing,
  ...props
}: TextInputProps & { label: string; trailing?: ReactNode }) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={{ color: colors.muted, fontFamily: font.medium, fontSize: 13 }}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          {
            backgroundColor: colors.surface,
            borderColor: focused ? colors.accent : colors.line,
          },
        ]}>
        <TextInput
          placeholderTextColor={colors.faint}
          {...props}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={[styles.input, { color: colors.text, fontFamily: font.medium }, props.style]}
        />
        {trailing}
      </View>
    </View>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const { colors } = useTheme();
  const width = `${Math.max(0, Math.min(1, value)) * 100}%`;
  return (
    <View style={[styles.track, { backgroundColor: colors.surface2 }]}>
      <View style={[styles.fill, { width, backgroundColor: colors.accent }]} />
    </View>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <Text style={{ color: colors.text, fontFamily: font.display, fontSize: 36 }}>{title}</Text>
      <Text style={{ color: colors.muted, fontFamily: font.regular, fontSize: 16, lineHeight: 22 }}>{body}</Text>
      {action}
    </View>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (next: T) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.segment, { backgroundColor: colors.surface2 }]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.segmentItem, { backgroundColor: selected ? colors.surface : 'transparent' }]}>
            <Text
              style={{
                color: colors.text,
                fontFamily: selected ? font.semibold : font.medium,
                fontSize: 14,
              }}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  eyebrow: { fontSize: 15, marginBottom: 4 },
  title: { fontSize: 40, lineHeight: 44, letterSpacing: -0.8 },
  subtitle: { fontSize: 16, lineHeight: 22, marginTop: 6 },
  button: {
    minHeight: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  field: { gap: 8 },
  inputWrap: {
    minHeight: 54,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: { flex: 1, fontSize: 16, paddingVertical: 14 },
  track: { height: 6, borderRadius: 99, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 99 },
  empty: { borderRadius: 24, borderWidth: 1, padding: 22, gap: 12 },
  segment: { flexDirection: 'row', borderRadius: 14, padding: 4, gap: 4 },
  segmentItem: { flex: 1, minHeight: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
