import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { ComponentMetrics, SpacingTokens } from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';
import { TypographyTokens } from '../typography/typographyTokens';
import { SecondaryButton } from './SecondaryButton';

export interface ErrorStateViewProps {
  title: string;
  message: string;
  retryTitle?: string;
  onRetry?: () => void;
}

export function ErrorStateView({
  title,
  message,
  retryTitle,
  onRetry,
}: ErrorStateViewProps): React.JSX.Element {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <Ionicons
        name="alert-circle-outline"
        size={ComponentMetrics.iconSizeLarge}
        color={theme.colors.error}
      />

      <View style={styles.textGroup}>
        <Text
          style={[
            TypographyTokens.title3,
            styles.centered,
            { color: theme.colors.primaryText },
          ]}
        >
          {title}
        </Text>
        <Text
          style={[
            TypographyTokens.subheadline,
            styles.centered,
            { color: theme.colors.secondaryText },
          ]}
        >
          {message}
        </Text>
      </View>

      {onRetry ? (
        <View style={styles.actionWrapper}>
          <SecondaryButton
            title={retryTitle ?? t('common.retry')}
            icon="refresh"
            onPress={onRetry}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    gap: SpacingTokens.md,
    padding: SpacingTokens.xl,
  },
  textGroup: {
    gap: SpacingTokens.xs,
    alignItems: 'center',
  },
  centered: {
    textAlign: 'center',
  },
  actionWrapper: {
    width: '100%',
    paddingTop: SpacingTokens.xs,
  },
});
