import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import {
  ComponentMetrics,
  OpacityTokens,
  RadiusTokens,
  SpacingTokens,
} from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';
import { TypographyTokens } from '../typography/typographyTokens';

export interface PrimaryButtonProps {
  title: string;
  icon?: keyof typeof Ionicons.glyphMap;
  isLoading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  onPress: () => void;
}

export function PrimaryButton({
  title,
  icon,
  isLoading = false,
  disabled = false,
  style,
  onPress,
}: PrimaryButtonProps): React.JSX.Element {
  const theme = useAppTheme();
  const inactive = disabled || isLoading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.wrapper,
        { shadowColor: theme.colors.shadowColor },
        style,
        { opacity: inactive ? OpacityTokens.disabled : pressed ? 0.9 : 1 },
      ]}
    >
      <LinearGradient
        colors={[theme.colors.peachAccent, theme.colors.primaryAccent]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.button}
      >
        <View style={styles.content}>
          {isLoading ? (
            <ActivityIndicator color={theme.colors.onAccent} />
          ) : icon ? (
            <Ionicons
              name={icon}
              size={ComponentMetrics.iconSizeSmall}
              color={theme.colors.onAccent}
            />
          ) : null}
          <Text style={[TypographyTokens.headline, { color: theme.colors.onAccent }]}>
            {title}
          </Text>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  button: {
    minHeight: ComponentMetrics.buttonHeight,
    borderRadius: RadiusTokens.pill,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SpacingTokens.lg,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
});
