import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme, type ColorSchemeName } from 'react-native';
import { auraLightColors, darkColors, type ThemeColors } from '../colors/colorTokens';

export interface AppTheme {
  colors: ThemeColors;
  isDark: boolean;
}

export const lightTheme: AppTheme = {
  colors: auraLightColors,
  isDark: false,
};

export const darkTheme: AppTheme = {
  colors: darkColors,
  isDark: true,
};

export const defaultTheme: AppTheme = lightTheme;

/**
 * Pure helper mapping OS color scheme to the active DreamGuide theme.
 * Falls back safely to Light theme when the platform reports null/undefined.
 */
export function resolveTheme(scheme: ColorSchemeName | null | undefined): AppTheme {
  return scheme === 'dark' ? darkTheme : lightTheme;
}

const ThemeContext = createContext<AppTheme>(defaultTheme);

export function ThemeProvider({
  children,
  theme,
}: {
  children: React.ReactNode;
  /** Optional explicit override intended only for tests/previews. */
  theme?: AppTheme;
}): React.JSX.Element {
  const systemScheme = useColorScheme();
  const value = useMemo(
    () => theme ?? resolveTheme(systemScheme),
    [theme, systemScheme],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): AppTheme {
  return useContext(ThemeContext);
}
