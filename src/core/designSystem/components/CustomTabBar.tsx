import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';

export interface CustomTabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  emitter: {
    emit: (options: {
      type: 'tabPress';
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
  };
  navigateToTab: (routeKey: string) => void;
}

interface TabMeta {
  titleKey: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
}

const TAB_META: Record<string, TabMeta> = {
  index: {
    titleKey: 'tab.home',
    activeIcon: 'home',
    inactiveIcon: 'home-outline',
  },
  entry: {
    titleKey: 'tab.dreamEntry',
    activeIcon: 'moon',
    inactiveIcon: 'moon-outline',
  },
  history: {
    titleKey: 'tab.dreamHistory',
    activeIcon: 'stats-chart',
    inactiveIcon: 'stats-chart-outline',
  },
  profile: {
    titleKey: 'tab.profile',
    activeIcon: 'person',
    inactiveIcon: 'person-outline',
  },
};

/**
 * Floating luminous pill tab bar matching the approved visual direction.
 * Active tab renders inside a deep slate-indigo circular indicator.
 */
export function CustomTabBar({
  state,
  emitter,
  navigateToTab,
}: CustomTabBarProps): React.JSX.Element {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.outer,
        { paddingBottom: Math.max(insets.bottom, SpacingTokens.sm) },
      ]}
    >
      <View
        style={[
          styles.container,
          {
            backgroundColor: theme.colors.tabBarSurface,
            borderColor: 'rgba(255, 255, 255, 0.9)',
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const meta = TAB_META[route.name] ?? {
            titleKey: route.name,
            activeIcon: 'ellipse',
            inactiveIcon: 'ellipse-outline',
          };
          const label = t(meta.titleKey);

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={label}
              testID={`tab_${route.name}`}
              style={styles.item}
            >
              <View
                style={[
                  styles.iconWrap,
                  isFocused && { backgroundColor: theme.colors.darkPill },
                ]}
              >
                <Ionicons
                  name={isFocused ? meta.activeIcon : meta.inactiveIcon}
                  size={ComponentMetrics.iconSizeMedium}
                  color={isFocused ? theme.colors.onAccent : theme.colors.secondaryText}
                />
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: SpacingTokens.lg,
    right: SpacingTokens.lg,
    bottom: 0,
  },
  container: {
    flexDirection: 'row',
    height: ComponentMetrics.tabBarHeight,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
    paddingHorizontal: SpacingTokens.sm,
    alignItems: 'center',
    justifyContent: 'space-around',
    shadowColor: '#5B4E96',
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: RadiusTokens.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
