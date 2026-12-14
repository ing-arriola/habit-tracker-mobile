export const font = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  display: 'Fraunces_600SemiBold',
  displayItalic: 'Fraunces_500Medium_Italic',
} as const;

export type Palette = {
  bg: string;
  canvas: string;
  surface: string;
  surface2: string;
  text: string;
  muted: string;
  faint: string;
  line: string;
  accent: string;
  onAccent: string;
  danger: string;
};

export const themes: Record<'light' | 'dark', Palette> = {
  dark: {
    bg: '#10110F',
    canvas: '#070807',
    surface: '#1C1D18',
    surface2: '#26271F',
    text: '#F4F2EA',
    muted: '#A39E93',
    faint: '#6F6B62',
    line: 'rgba(244,242,234,0.12)',
    accent: '#D6F25C',
    onAccent: '#14150F',
    danger: '#FF7A6B',
  },
  light: {
    bg: '#F6F4EE',
    canvas: '#E4E1D8',
    surface: '#FFFDF8',
    surface2: '#EFECE3',
    text: '#161714',
    muted: '#6E6A62',
    faint: '#9A958C',
    line: 'rgba(22,23,20,0.10)',
    accent: '#D6F25C',
    onAccent: '#14150F',
    danger: '#C24132',
  },
};

export const HABIT_COLORS = [
  '#F0A36B',
  '#F28B82',
  '#F5C16C',
  '#D6F25C',
  '#7DDBA0',
  '#7EC8C3',
  '#8EB6FF',
  '#C4B5FD',
  '#F2A3C7',
  '#E7E1D6',
] as const;

export const HABIT_ICONS = [
  '✏️',
  '📚',
  '🏃',
  '🧘',
  '💧',
  '🌙',
  '🍎',
  '🧠',
  '🎹',
  '🌿',
  '💪',
  '🛌',
  '📝',
  '🎯',
  '☀️',
  '🧹',
  '🚶',
  '🎧',
  '💬',
  '🎨',
] as const;

export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function withAlpha(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}
