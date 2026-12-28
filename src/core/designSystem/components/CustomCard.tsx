import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';

export function CustomCard({
  children,
  padding = SpacingTokens.md,
  style,
}: {
  children: React.ReactNode;
  padding?: number;
  style?: ViewStyle;
}): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        {
          padding,
          backgroundColor: theme.colors.cardBackground,
          borderColor: theme.colors.subtleBorder,
          borderWidth: ComponentMetrics.borderWidth,
          shadowColor: theme.colors.shadowColor,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: RadiusTokens.lg,
    borderCurve: 'continuous',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
});
