import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';
import { TypographyTokens } from '../typography/typographyTokens';

export interface CustomTextEditorProps {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
}

export function CustomTextEditor({
  label,
  placeholder,
  value,
  onChangeText,
}: CustomTextEditorProps): React.JSX.Element {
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
        multiline
        textAlignVertical="top"
        keyboardAppearance={theme.isDark ? 'dark' : 'light'}
        style={[
          TypographyTokens.body,
          styles.editor,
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
  editor: {
    minHeight: ComponentMetrics.textEditorMinHeight,
    borderRadius: RadiusTokens.md,
    borderWidth: ComponentMetrics.borderWidth,
    paddingHorizontal: SpacingTokens.md,
    paddingVertical: SpacingTokens.sm,
  },
});
