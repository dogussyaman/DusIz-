import React from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SpacingTokens } from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';
import { TypographyTokens } from '../typography/typographyTokens';

export function LoadingView({ message }: { message?: string }): React.JSX.Element {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={theme.colors.primaryAccent} />
      <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
        {message ?? t('common.loading')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SpacingTokens.md,
    padding: SpacingTokens.xl,
  },
});
