import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { ComponentMetrics, RadiusTokens } from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';

export interface IconButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  accessibilityLabel: string;
  tint?: string;
  onPress: () => void;
}

export function IconButton({
  icon,
  accessibilityLabel,
  tint,
  onPress,
}: IconButtonProps): React.JSX.Element {
  const theme = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: theme.colors.cardBackground,
          borderColor: theme.colors.subtleBorder,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Ionicons
        name={icon}
        size={ComponentMetrics.iconSizeMedium}
        color={tint ?? theme.colors.primaryText}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: ComponentMetrics.iconButtonSize,
    height: ComponentMetrics.iconButtonSize,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
