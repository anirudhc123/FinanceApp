export interface Colors {
  bg: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  primary: string;
  primaryLight: string;
  onPrimary: string;
  hero: string;
  heroMuted: string;
  income: string;
  expense: string;
  transfer: string;
  warning: string;
  dangerBg: string;
  keypad: string;
}

export const lightColors: Colors = {
  bg: '#F4F6FA',
  card: '#FFFFFF',
  text: '#111827',
  muted: '#6B7280',
  border: '#E5E7EB',
  primary: '#4F46E5',
  primaryLight: '#EEF2FF',
  onPrimary: '#FFFFFF',
  hero: '#4F46E5',
  heroMuted: '#C7D2FE',
  income: '#059669',
  expense: '#DC2626',
  transfer: '#2563EB',
  warning: '#D97706',
  dangerBg: '#FEE2E2',
  keypad: '#F3F4F6',
};

export const darkColors: Colors = {
  bg: '#0B1120',
  card: '#1A2234',
  text: '#F3F4F6',
  muted: '#9CA3AF',
  border: '#2D3748',
  primary: '#818CF8',
  primaryLight: '#272B4F',
  onPrimary: '#0B1120',
  hero: '#3730A3',
  heroMuted: '#C7D2FE',
  income: '#34D399',
  expense: '#F87171',
  transfer: '#60A5FA',
  warning: '#FBBF24',
  dangerBg: '#3B1219',
  keypad: '#252F44',
};

export type ThemeMode = 'system' | 'light' | 'dark';

export const palette = [
  '#4F46E5', '#059669', '#DC2626', '#D97706', '#2563EB',
  '#DB2777', '#7C3AED', '#0891B2', '#65A30D', '#EA580C',
];

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 };
