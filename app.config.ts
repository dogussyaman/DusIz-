import type { ConfigContext, ExpoConfig } from 'expo/config';

const displayName = process.env.EXPO_PUBLIC_APP_DISPLAY_NAME?.trim() || 'Rüya Rehberi';
const primaryBackground = '#F6F4FC';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: displayName,
  slug: 'dreamguide',
  scheme: 'dreamguide',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/images/concepts/app-icon-concept.jpg',
  userInterfaceStyle: 'automatic',
  backgroundColor: primaryBackground,
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.dreamguide.app',
    userInterfaceStyle: 'automatic',
  },
  android: {
    package: 'com.dreamguide.app',
    adaptiveIcon: {
      backgroundColor: primaryBackground,
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
  },
  web: {
    favicon: './assets/favicon.png',
    bundler: 'metro',
  },
  plugins: [
    ['expo-router', { root: './app' }],
    [
      'expo-audio',
      {
        microphonePermission:
          'Rüyanı sesli anlatabilmen için mikrofon izni gerekiyor.',
      },
    ],
    'expo-localization',
    'expo-secure-store',
    'expo-sqlite',
    'expo-web-browser',
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    appEnvironment: process.env.EXPO_PUBLIC_APP_ENVIRONMENT?.trim() || 'development',
    codeName: 'DreamGuide',
  },
});
