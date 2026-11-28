import { createGlobalStyles, darkColors, lightColors, ThemeColors } from '@/styles/global';
import React, { createContext, useContext, useMemo, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  colors: ThemeColors;
  globalStyles: ReturnType<typeof createGlobalStyles>;
}

// Holds the active light or dark theme context for the app
const ThemeContext = createContext<ThemeContextValue | null>(null);

// Provides theme state, colors, and global styles to all child screens
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>('light');

  const value = useMemo(() => {
    const activeColors = theme === 'dark' ? darkColors : lightColors;
    return {
      theme,
      setTheme,
      colors: activeColors,
      globalStyles: createGlobalStyles(activeColors),
    };
  }, [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// Returns the current theme mode, colors, and global styles from context
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}