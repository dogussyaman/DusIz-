import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { RadiusTokens, SpacingTokens } from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';

export function PrototypeBadge({ label }: { label?: string }): React.JSX.Element {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: theme.colors.softLavenderSurface },
      ]}
    >
      <Ionicons name="sparkles-outline" size={11} color={theme.colors.primaryAccent} />
      <Text style={[TypographyTokens.badge, { color: theme.colors.primaryAccent }]}>
        {label ?? t('prototype.badge')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SpacingTokens.xs + 2,
    paddingVertical: 3,
    borderRadius: RadiusTokens.pill,
  },
});
