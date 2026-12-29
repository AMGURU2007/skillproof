import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_KEY = 'skillproof_mobile_theme';

export const PALETTES = {
  dark: {
    mode: 'dark',
    bgMain: '#080D18',
    bgSecondary: '#101827',
    bgCard: '#141F30',
    bgElevated: '#1A2638',
    textPrimary: '#F4F7FB',
    textSecondary: '#A8B3C5',
    textMuted: '#748197',
    primary: '#20C5E8',
    secondary: '#3985F6',
    success: '#39C98A',
    ai: '#8B7CF6',
    warning: '#F5B041',
    error: '#F06A6A',
    border: 'rgba(148, 163, 184, 0.18)',
    // Soft badge surfaces
    cyanBg: 'rgba(32, 197, 232, 0.14)',
    royalBg: 'rgba(57, 133, 246, 0.16)',
    emeraldBg: 'rgba(57, 201, 138, 0.15)',
    aiBg: 'rgba(139, 124, 246, 0.16)',
    amberBg: 'rgba(245, 176, 65, 0.15)',
    coralBg: 'rgba(240, 106, 106, 0.15)',
    neutralBg: 'rgba(148, 163, 184, 0.14)',
  },
  light: {
    mode: 'light',
    bgMain: '#F5F7FB',
    bgSecondary: '#FFFFFF',
    bgCard: '#FFFFFF',
    bgElevated: '#EEF3F9',
    textPrimary: '#172033',
    textSecondary: '#526176',
    textMuted: '#78869B',
    primary: '#089FC5',
    secondary: '#356DEB',
    success: '#16865B',
    ai: '#6D5CE7',
    warning: '#D9820B',
    error: '#D93F4C',
    border: '#DCE4EE',
    // Soft badge surfaces
    cyanBg: 'rgba(8, 159, 197, 0.11)',
    royalBg: 'rgba(53, 109, 235, 0.10)',
    emeraldBg: 'rgba(22, 134, 91, 0.11)',
    aiBg: 'rgba(109, 92, 231, 0.11)',
    amberBg: 'rgba(217, 130, 11, 0.12)',
    coralBg: 'rgba(217, 63, 76, 0.10)',
    neutralBg: '#EEF3F9',
  },
};

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [theme, setThemeState] = useState('system');

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY)
      .then((saved) => {
        if (saved === 'dark' || saved === 'light' || saved === 'system') {
          setThemeState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setTheme = useCallback(async (next) => {
    if (next !== 'dark' && next !== 'light' && next !== 'system') return;
    setThemeState(next);
    try {
      await AsyncStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore storage error
    }
  }, []);

  const resolvedTheme = theme === 'system' ? (systemScheme === 'light' ? 'light' : 'dark') : theme;
  const colors = PALETTES[resolvedTheme];

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        isDark: resolvedTheme === 'dark',
        colors,
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
