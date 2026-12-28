import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getTheme, type ThemeColors, type ColorScheme } from './theme';

export type ThemeMode = 'system' | 'light' | 'dark';

interface ThemeContextValue {
  colors:  ThemeColors;
  scheme:  ColorScheme;
  mode:    ThemeMode;
  setMode: (m: ThemeMode) => void;
  isDark:  boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const PREF_KEY = 'theme:mode';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    AsyncStorage.getItem(PREF_KEY).then(saved => {
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        setModeState(saved);
      }
    });
  }, []);

  async function setMode(m: ThemeMode) {
    setModeState(m);
    await AsyncStorage.setItem(PREF_KEY, m);
  }

  const scheme: ColorScheme =
    mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  return (
    <ThemeContext.Provider value={{ colors: getTheme(scheme), scheme, mode, setMode, isDark: scheme === 'dark' }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

export function useColors(): ThemeColors {
  return useTheme().colors;
}
