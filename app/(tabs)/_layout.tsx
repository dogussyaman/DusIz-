import { Ionicons } from '@expo/vector-icons';
import { NativeTabs } from 'expo-router/native-tabs';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';

/**
 * Native platform tab bar powered by Expo Router NativeTabs.
 * - iOS 26+: System Liquid Glass floating capsule tab bar automatically follows system theme.
 * - iOS 17–25: Native UITabBar with dynamic Light/Dark systemChromeMaterial fallback.
 * - Android: Native Material BottomNavigationView with Ionicons VectorIcon.
 * No extra custom glass overlay is stacked on top of NativeTabs.
 */
export default function TabsLayout(): React.JSX.Element {
  const { t } = useTranslation();
  const theme = useAppTheme();

  return (
    <NativeTabs
      tintColor={theme.colors.primaryAccent}
      iconColor={{
        default: theme.colors.secondaryText,
        selected: theme.colors.primaryAccent,
      }}
      labelStyle={{
        default: { color: theme.colors.secondaryText },
        selected: { color: theme.colors.primaryAccent, fontWeight: '600' },
      }}
      blurEffect={
        theme.isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'
      }
      minimizeBehavior="automatic"
      activityEnabled
      indicatorColor={theme.colors.tabIndicatorColor}
      tabBarRespectsIMEInsets
    >
      <NativeTabs.Trigger name="index" testID="tab_index">
        <NativeTabs.Trigger.Icon
          sf="house.fill"
          src={
            <NativeTabs.Trigger.VectorIcon family={Ionicons} name="home" />
          }
        />
        <NativeTabs.Trigger.Label>{t('tab.home')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="history" testID="tab_history">
        <NativeTabs.Trigger.Icon
          sf="book.closed.fill"
          src={
            <NativeTabs.Trigger.VectorIcon family={Ionicons} name="book" />
          }
        />
        <NativeTabs.Trigger.Label>{t('tab.dreams')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="explore" testID="tab_explore">
        <NativeTabs.Trigger.Icon
          sf="sparkles"
          src={
            <NativeTabs.Trigger.VectorIcon family={Ionicons} name="sparkles" />
          }
        />
        <NativeTabs.Trigger.Label>{t('tab.explore')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile" testID="tab_profile">
        <NativeTabs.Trigger.Icon
          sf="person.crop.circle"
          src={
            <NativeTabs.Trigger.VectorIcon
              family={Ionicons}
              name="person-circle"
            />
          }
        />
        <NativeTabs.Trigger.Label>{t('tab.profile')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
