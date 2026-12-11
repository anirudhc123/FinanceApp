import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import { useData } from './data/DataContext';
import { AppStyles, makeStyles } from './styles';
import { Colors, darkColors, lightColors, ThemeMode } from './theme';

interface ThemeValue {
  colors: Colors;
  styles: AppStyles;
  isDark: boolean;
  mode: ThemeMode;
  setMode(mode: ThemeMode): void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const { settings, setSetting } = useData();
  const mode = (settings.theme as ThemeMode) ?? 'system';
  const isDark = mode === 'dark' || (mode === 'system' && system === 'dark');

  const value = useMemo<ThemeValue>(() => {
    const colors = isDark ? darkColors : lightColors;
    return {
      colors,
      styles: makeStyles(colors),
      isDark,
      mode,
      setMode: (m) => setSetting('theme', m === 'system' ? null : m),
    };
  }, [isDark, mode, setSetting]);

  // Root window colour (visible behind screens during transitions / keyboard).
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(value.colors.bg).catch(() => {});
  }, [value.colors.bg]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
