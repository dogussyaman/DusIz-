import { BlurView } from 'expo-blur';
import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';

/** Frosted translucent glass card tuned for luminous pastel aura surfaces. */
export function GlassCard({
  children,
  padding = SpacingTokens.lg,
  style,
}: {
  children: React.ReactNode;
  padding?: number;
  style?: ViewStyle;
}): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <View style={[styles.outer, { shadowColor: theme.colors.shadowColor }, style]}>
      <BlurView
        intensity={36}
        tint={theme.isDark ? 'dark' : 'light'}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: theme.colors.cardBackground,
          },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.borderOverlay,
          {
            borderColor: theme.colors.glassBorder,
          },
        ]}
      />
      <View style={{ padding }}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    borderRadius: RadiusTokens.xl,
    overflow: 'hidden',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  borderOverlay: {
    borderRadius: RadiusTokens.xl,
    borderWidth: ComponentMetrics.borderWidth,
  },
});
