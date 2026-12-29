import i18n from '@/core/localization/i18n';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider as NavigationThemeProvider,
  useRouter,
  type Theme as NavigationTheme,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useMemo, useState } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LaunchSplashOverlay } from '@/core/designSystem/components';
import { ThemeProvider, useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { DependencyProvider, useDependencies } from '@/di/DependencyProvider';
import { AuthProvider } from '@/features/authentication/AuthContext';
import { DreamDraftProvider } from '@/features/dreamEntry/DreamDraftContext';
import { DreamsProvider } from '@/features/dreams/DreamsContext';

function CloseHeaderButton(): React.JSX.Element {
  const router = useRouter();
  const { t } = useTranslation();
  const theme = useAppTheme();
  return (
    <Pressable onPress={() => router.back()} accessibilityRole="button">
      <Text style={[TypographyTokens.bodyEmphasis, { color: theme.colors.primaryAccent }]}>
        {t('common.close')}
      </Text>
    </Pressable>
  );
}

function RootNavigator(): React.JSX.Element {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const { environment } = useDependencies();
  const [showSplash, setShowSplash] = useState(true);

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  const navigationTheme: NavigationTheme = useMemo(() => {
    const base = theme.isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: theme.isDark,
      colors: {
        ...base.colors,
        primary: theme.colors.primaryAccent,
        background: theme.colors.primaryBackground,
        card: theme.colors.primaryBackground,
        text: theme.colors.primaryText,
        border: theme.colors.subtleBorder,
        notification: theme.colors.coralAccent,
      },
    };
  }, [theme]);

  return (
    <NavigationThemeProvider value={navigationTheme}>
      <View style={[styles.root, { backgroundColor: theme.colors.primaryBackground }]}>
        <StatusBar style={theme.isDark ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: theme.colors.primaryBackground },
            headerTintColor: theme.colors.primaryText,
            headerTitleStyle: TypographyTokens.headline,
            contentStyle: { backgroundColor: theme.colors.primaryBackground },
            headerShadowVisible: false,
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Screen
            name="(tabs)"
            options={{ headerShown: false, title: t('common.back') }}
          />
          <Stack.Screen name="entry" options={{ title: t('dreamEntry.title') }} />
          <Stack.Screen
            name="analysis/[dreamId]"
            options={{ title: t('analysis.navTitle') }}
          />
          <Stack.Screen name="dictionary" options={{ title: t('dictionary.title') }} />
          <Stack.Screen
            name="explore/science/[slug]"
            options={{ title: 'Uyku Bilimi' }}
          />
          <Stack.Screen
            name="explore/symbol/[slug]"
            options={{ title: 'Rüya Sembolü' }}
          />
          <Stack.Screen
            name="explore/interpretations/search"
            options={{ title: t('interpretations.title') }}
          />
          <Stack.Screen
            name="explore/interpretations/[id]"
            options={{ title: t('interpretations.title') }}
          />
          <Stack.Screen name="favorites" options={{ title: t('favorites.title') }} />
          <Stack.Screen name="settings" options={{ title: t('settings.title') }} />
          <Stack.Screen name="privacy" options={{ title: t('legal.screenTitle') }} />
          <Stack.Screen name="subscription" options={{ title: t('common.premium') }} />
          <Stack.Screen name="orb-preview" options={{ title: t('orb.screenTitle') }} />
          <Stack.Screen
            name="subscription-modal"
            options={{
              title: t('common.premium'),
              presentation: 'modal',
              headerRight: () => <CloseHeaderButton />,
            }}
          />
          <Stack.Screen
            name="auth"
            options={{
              title: t('auth.title'),
              presentation: 'modal',
              headerRight: () => <CloseHeaderButton />,
            }}
          />
          <Stack.Screen
            name="onboarding"
            options={{
              headerShown: false,
              presentation: 'fullScreenModal',
            }}
          />
        </Stack>
        {showSplash ? (
          <LaunchSplashOverlay
            brandName={environment.brandDisplayName}
            tagline={t('splash.tagline')}
            onFinish={handleSplashFinish}
          />
        ) : null}
      </View>
    </NavigationThemeProvider>
  );
}

export default function RootLayout(): React.JSX.Element {
  return (
    <I18nextProvider i18n={i18n}>
      <SafeAreaProvider>
        <ThemeProvider>
          <DependencyProvider>
            <AuthProvider>
              <DreamsProvider>
                <DreamDraftProvider>
                  <RootNavigator />
                </DreamDraftProvider>
              </DreamsProvider>
            </AuthProvider>
          </DependencyProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </I18nextProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
