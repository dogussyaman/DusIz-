import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme, type ColorSchemeName } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { auraLightColors, darkColors, type ThemeColors } from '../colors/colorTokens';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface AppTheme {
  colors: ThemeColors;
  isDark: boolean;
}

export interface ThemePreferenceValue {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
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
const THEME_STORAGE_KEY = 'dreamguide.theme-mode';

export function resolveTheme(scheme: ColorSchemeName | null | undefined): AppTheme {
  return scheme === 'dark' ? darkTheme : lightTheme;
}

export function resolveThemeMode(
  mode: ThemeMode,
  systemScheme: ColorSchemeName | null | undefined,
): AppTheme {
  if (mode === 'dark') return darkTheme;
  if (mode === 'light') return lightTheme;
  return resolveTheme(systemScheme);
}

const ThemeContext = createContext<AppTheme>(defaultTheme);
const ThemePreferenceContext = createContext<ThemePreferenceValue>({
  themeMode: 'system',
  setThemeMode: async () => undefined,
});

export function ThemeProvider({
  children,
  theme,
}: {
  children: React.ReactNode;
  /** Optional explicit override intended only for tests/previews. */
  theme?: AppTheme;
}): React.JSX.Element {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    let active = true;
    void SecureStore.getItemAsync(THEME_STORAGE_KEY)
      .then((storedMode) => {
        if (
          active &&
          (storedMode === 'system' || storedMode === 'light' || storedMode === 'dark')
        ) {
          setThemeModeState(storedMode);
        }
      })
      .catch(() => {
        // A storage failure should never prevent the app from using the system theme.
      });
    return () => {
      active = false;
    };
  }, []);

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    setThemeModeState(mode);
    try {
      await SecureStore.setItemAsync(THEME_STORAGE_KEY, mode);
    } catch {
      // Keep the in-memory choice for this session if persistence is unavailable.
    }
  }, []);

  const value = useMemo(
    () => theme ?? resolveThemeMode(themeMode, systemScheme),
    [theme, themeMode, systemScheme],
  );
  const preferenceValue = useMemo(
    () => ({ themeMode, setThemeMode }),
    [themeMode, setThemeMode],
  );

  return (
    <ThemePreferenceContext.Provider value={preferenceValue}>
      <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
    </ThemePreferenceContext.Provider>
  );
}

export function useAppTheme(): AppTheme {
  return useContext(ThemeContext);
}

export function useThemePreference(): ThemePreferenceValue {
  return useContext(ThemePreferenceContext);
}
