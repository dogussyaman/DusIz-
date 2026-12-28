import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';
import { TypographyTokens } from '../typography/typographyTokens';

export interface CustomTextFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  keyboardType?: 'default' | 'email-address';
}

export function CustomTextField({
  label,
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  autoCapitalize = 'sentences',
  keyboardType = 'default',
}: CustomTextFieldProps): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <View style={styles.container}>
      <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.mutedText}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        keyboardAppearance={theme.isDark ? 'dark' : 'light'}
        style={[
          TypographyTokens.body,
          styles.input,
          {
            color: theme.colors.primaryText,
            backgroundColor: theme.colors.cardBackground,
            borderColor: theme.colors.subtleBorder,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: SpacingTokens.xs,
  },
  input: {
    minHeight: ComponentMetrics.textFieldMinHeight,
    borderRadius: RadiusTokens.md,
    borderWidth: ComponentMetrics.borderWidth,
    paddingHorizontal: SpacingTokens.md,
  },
});
