import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type ViewStyle,
} from 'react-native';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';
import { TypographyTokens } from '../typography/typographyTokens';

export interface GlassSearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  clearLabel: string;
  editable?: boolean;
  maxLength?: number;
  style?: ViewStyle;
}

/**
 * Shared frosted-glass pill search bar aligned with DreamGuide's liquid-glass language.
 */
export function GlassSearchBar({
  value,
  onChangeText,
  placeholder,
  clearLabel,
  editable = true,
  maxLength,
  style,
}: GlassSearchBarProps): React.JSX.Element {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.outer,
        {
          borderColor: theme.colors.glassBorder,
          shadowColor: theme.colors.shadowColor,
          opacity: editable ? 1 : 0.65,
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
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: theme.isDark
              ? 'rgba(32, 30, 50, 0.56)'
              : 'rgba(255, 255, 255, 0.62)',
          },
        ]}
      />
      <Ionicons
        name="search-outline"
        size={ComponentMetrics.iconSizeSmall}
        color={theme.colors.secondaryText}
      />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.mutedText}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        editable={editable}
        maxLength={maxLength}
        keyboardAppearance={theme.isDark ? 'dark' : 'light'}
        style={[
          TypographyTokens.subheadline,
          styles.input,
          { color: theme.colors.primaryText },
        ]}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => onChangeText('')}
          accessibilityRole="button"
          accessibilityLabel={clearLabel}
          hitSlop={8}
        >
          <Ionicons
            name="close-circle"
            size={ComponentMetrics.iconSizeSmall}
            color={theme.colors.mutedText}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
    minHeight: ComponentMetrics.textFieldMinHeight,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
    paddingHorizontal: SpacingTokens.md,
    overflow: 'hidden',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  input: {
    flex: 1,
    paddingVertical: SpacingTokens.xs,
  },
});
