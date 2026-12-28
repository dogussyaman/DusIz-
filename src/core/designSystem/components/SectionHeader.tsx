import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SpacingTokens } from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';
import { TypographyTokens } from '../typography/typographyTokens';

export function SectionHeader({
  title,
  actionTitle,
  onActionPress,
  actionAccessory,
}: {
  title: string;
  actionTitle?: string;
  onActionPress?: () => void;
  actionAccessory?: React.ReactNode;
}): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <View style={styles.row}>
      <Text style={[TypographyTokens.title3, { color: theme.colors.primaryText }]}>
        {title}
      </Text>
      {actionTitle && onActionPress ? (
        <View style={styles.actionGroup}>
          <Pressable onPress={onActionPress} accessibilityRole="button">
            <Text
              style={[TypographyTokens.subheadline, { color: theme.colors.primaryAccent }]}
            >
              {actionTitle}
            </Text>
          </Pressable>
          {actionAccessory ?? null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
});
