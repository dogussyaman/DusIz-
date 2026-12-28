import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';
import { TypographyTokens } from '../typography/typographyTokens';

export interface GlassTabItem<T extends string = string> {
  key: T;
  label: string;
  /** Optional compact badge displayed next to the tab label (e.g. "Avantajlı"). */
  badge?: string;
}

export interface GlassSegmentedTabsProps<T extends string = string> {
  items: GlassTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /**
   * 'equal' stretches every segment evenly.
   * 'proportional' sizes segments around their label length while still filling the glass bar.
   */
  distribution?: 'equal' | 'proportional';
  accessibilityLabel?: string;
  style?: ViewStyle;
}

interface SegmentRect {
  x: number;
  width: number;
}

const TRACK_PADDING = 4;
const SPRING_CONFIG = {
  damping: 24,
  stiffness: 280,
  mass: 0.8,
};

/**
 * Reusable frosted glass segmented tab bar aligned with DreamGuide's liquid-glass language.
 * Renders a blurred translucent track with a gliding elevated glass indicator thumb.
 */
export function GlassSegmentedTabs<T extends string = string>({
  items,
  value,
  onChange,
  distribution = 'equal',
  accessibilityLabel,
  style,
}: GlassSegmentedTabsProps<T>): React.JSX.Element {
  const theme = useAppTheme();
  const [layouts, setLayouts] = useState<Record<string, SegmentRect>>({});
  const [reduceMotion, setReduceMotion] = useState(false);
  const hasPlacedThumbRef = useRef(false);

  const thumbX = useSharedValue(0);
  const thumbWidth = useSharedValue(0);
  const thumbOpacity = useSharedValue(0);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((flag) => {
        if (active) {
          setReduceMotion(flag);
        }
      })
      .catch(() => {
        // Ignore lookup failures and keep smooth spring animation.
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSegmentLayout = useCallback((key: string, event: LayoutChangeEvent) => {
    const { x, width } = event.nativeEvent.layout;
    setLayouts((prev) => {
      const current = prev[key];
      if (current && Math.abs(current.x - x) < 0.5 && Math.abs(current.width - width) < 0.5) {
        return prev;
      }
      return { ...prev, [key]: { x, width } };
    });
  }, []);

  const activeLayout = layouts[value];

  useEffect(() => {
    if (!activeLayout || activeLayout.width <= 0) {
      return;
    }

    if (!hasPlacedThumbRef.current || reduceMotion) {
      hasPlacedThumbRef.current = true;
      thumbX.value = activeLayout.x;
      thumbWidth.value = activeLayout.width;
      thumbOpacity.value = 1;
      return;
    }

    thumbX.value = withSpring(activeLayout.x, SPRING_CONFIG);
    thumbWidth.value = withSpring(activeLayout.width, SPRING_CONFIG);
    thumbOpacity.value = 1;
  }, [activeLayout, reduceMotion, thumbOpacity, thumbWidth, thumbX]);

  const thumbAnimatedStyle = useAnimatedStyle(() => ({
    opacity: thumbOpacity.value,
    width: thumbWidth.value,
    transform: [{ translateX: thumbX.value }],
  }));

  const trackFill = theme.isDark
    ? 'rgba(32, 30, 50, 0.54)'
    : 'rgba(255, 255, 255, 0.44)';
  const thumbFill = theme.isDark
    ? theme.colors.tabIndicatorColor
    : 'rgba(255, 255, 255, 0.88)';
  const thumbBorder = theme.isDark
    ? 'rgba(195, 183, 255, 0.34)'
    : 'rgba(255, 255, 255, 0.96)';
  const sheenColors: readonly [string, string] = theme.isDark
    ? ['rgba(255, 255, 255, 0.12)', 'rgba(255, 255, 255, 0)']
    : ['rgba(255, 255, 255, 0.55)', 'rgba(255, 255, 255, 0.04)'];

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.outer,
        {
          shadowColor: theme.colors.shadowColor,
        },
        style,
      ]}
    >
      <BlurView
        intensity={theme.isDark ? 34 : 42}
        tint={theme.isDark ? 'dark' : 'light'}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: trackFill }]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={sheenColors}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.trackBorder,
          { borderColor: theme.colors.glassBorder },
        ]}
      />

      <View style={styles.trackContent}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              backgroundColor: thumbFill,
              borderColor: thumbBorder,
              shadowColor: theme.colors.shadowColor,
            },
            thumbAnimatedStyle,
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={sheenColors}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[StyleSheet.absoluteFill, styles.thumbSheen]}
          />
        </Animated.View>

        {items.map((item) => {
          const active = item.key === value;
          return (
            <Pressable
              key={item.key}
              onLayout={(event) => handleSegmentLayout(item.key, event)}
              onPress={() => {
                if (!active) {
                  onChange(item.key);
                }
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [
                styles.segment,
                distribution === 'equal' ? styles.segmentEqual : styles.segmentProportional,
                { opacity: pressed && !active ? 0.65 : 1 },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  TypographyTokens.caption,
                  styles.segmentLabel,
                  {
                    color: active
                      ? theme.isDark
                        ? theme.colors.primaryText
                        : theme.colors.primaryText
                      : theme.colors.secondaryText,
                    fontWeight: active ? '600' : '500',
                  },
                ]}
              >
                {item.label}
              </Text>
              {item.badge ? (
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: active
                        ? theme.colors.primaryAccent
                        : theme.colors.softLavenderSurface,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      TypographyTokens.badge,
                      {
                        color: active
                          ? theme.colors.onAccent
                          : theme.colors.primaryAccent,
                      },
                    ]}
                  >
                    {item.badge}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    borderRadius: RadiusTokens.pill,
    overflow: 'hidden',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  trackBorder: {
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
  },
  trackContent: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    padding: TRACK_PADDING,
  },
  thumb: {
    position: 'absolute',
    top: TRACK_PADDING,
    bottom: TRACK_PADDING,
    left: 0,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
    overflow: 'hidden',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  thumbSheen: {
    borderRadius: RadiusTokens.pill,
  },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SpacingTokens.xxs + 2,
    minHeight: 36,
    paddingVertical: SpacingTokens.xs,
    borderRadius: RadiusTokens.pill,
  },
  segmentEqual: {
    flex: 1,
    paddingHorizontal: SpacingTokens.xs,
  },
  segmentProportional: {
    flexGrow: 1,
    paddingHorizontal: SpacingTokens.sm,
  },
  segmentLabel: {
    textAlign: 'center',
  },
  badge: {
    paddingHorizontal: SpacingTokens.xs,
    paddingVertical: 2,
    borderRadius: RadiusTokens.pill,
  },
});
