import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ComponentMetrics,
  OpacityTokens,
  RadiusTokens,
  SpacingTokens,
} from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';
import { TypographyTokens } from '../typography/typographyTokens';

export interface SecondaryButtonProps {
  title: string;
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  onPress: () => void;
}

export function SecondaryButton({
  title,
  icon,
  disabled = false,
  onPress,
}: SecondaryButtonProps): React.JSX.Element {
  const theme = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: theme.colors.cardBackground,
          borderColor: theme.colors.subtleBorder,
          opacity: disabled ? OpacityTokens.disabled : pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={styles.content}>
        {icon ? (
          <Ionicons
            name={icon}
            size={ComponentMetrics.iconSizeSmall}
            color={theme.colors.primaryText}
          />
        ) : null}
        <Text
          style={[TypographyTokens.bodyEmphasis, { color: theme.colors.primaryText }]}
        >
          {title}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    minHeight: ComponentMetrics.secondaryButtonHeight,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SpacingTokens.md,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
});
