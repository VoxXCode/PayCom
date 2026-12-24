import '@/global.css';

import { Platform } from 'react-native';

export const Brand = {
  orange: '#FE6900',
  orangeSoft: '#FFF3EB',
  woodsmoke: '#1A1A1A',
  concrete: '#F2F2F2',
  concreteLight: '#F7F7F7',
  doveGray: '#6A6A6A',
  white: '#FFFFFF',
  border: '#EAEAEA',
  success: '#22C55E',
  danger: '#DC2626',
} as const;

export const Colors = {
  light: {
    text: '#1A1A1A',
    background: '#FFFFFF',
    backgroundElement: '#F2F2F2',
    backgroundSelected: '#EAEAEA',
    textSecondary: '#6A6A6A',
    accent: '#FE6900',
  },
  dark: {
    text: '#1A1A1A',
    background: '#FFFFFF',
    backgroundElement: '#F2F2F2',
    backgroundSelected: '#EAEAEA',
    textSecondary: '#6A6A6A',
    accent: '#FE6900',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'Inter-Regular',
    serif: 'ui-serif',
    rounded: 'Inter-Medium',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'Inter-Regular',
    serif: 'serif',
    rounded: 'Inter-Medium',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 88, android: 88 }) ?? 88;
export const MaxContentWidth = 480;
