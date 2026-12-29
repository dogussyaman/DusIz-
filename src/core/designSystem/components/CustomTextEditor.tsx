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
  maxLength?: number;
  onChangeText: (text: string) => void;
}

export function CustomTextEditor({
  label,
  placeholder,
  value,
  maxLength,
  onChangeText,
}: CustomTextEditorProps): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
          {label}
        </Text>
        {typeof maxLength === 'number' ? (
          <Text
            style={[
              TypographyTokens.badge,
              {
                color:
                  value.length >= maxLength
                    ? theme.colors.error
                    : theme.colors.mutedText,
              },
            ]}
          >
            {value.length} / {maxLength}
          </Text>
        ) : null}
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.mutedText}
        maxLength={maxLength}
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
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
