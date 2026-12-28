import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { RadiusTokens, SpacingTokens } from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';
import { TypographyTokens } from '../typography/typographyTokens';

export function PremiumBadge({ title }: { title?: string }): React.JSX.Element {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const label = title ?? t('common.premium');

  return (
    <View
      accessibilityLabel={label}
      style={[styles.badge, { backgroundColor: theme.colors.darkPill }]}
    >
      <Ionicons name="sparkles" size={12} color={theme.colors.goldAccent} />
      <Text style={[TypographyTokens.badge, { color: theme.colors.onDarkPill }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xxs,
    paddingHorizontal: SpacingTokens.sm,
    paddingVertical: SpacingTokens.xxs,
    borderRadius: RadiusTokens.pill,
  },
});
