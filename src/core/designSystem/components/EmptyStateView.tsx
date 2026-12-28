import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';
import { TypographyTokens } from '../typography/typographyTokens';
import { SecondaryButton } from './SecondaryButton';

export interface EmptyStateViewProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  actionTitle?: string;
  onActionPress?: () => void;
  trailingAction?: React.ReactNode;
}

export function EmptyStateView({
  icon,
  title,
  message,
  actionTitle,
  onActionPress,
  trailingAction,
}: EmptyStateViewProps): React.JSX.Element {
  const theme = useAppTheme();
  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: theme.colors.cardBackground,
            borderColor: theme.colors.subtleBorder,
          },
        ]}
      >
        <Ionicons
          name={icon}
          size={ComponentMetrics.iconSizeLarge}
          color={theme.colors.primaryAccent}
        />
      </View>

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

      {actionTitle && onActionPress ? (
        <View style={[styles.actionWrapper, trailingAction ? styles.actionRow : null]}>
          <View style={trailingAction ? styles.actionGrow : styles.actionFull}>
            <SecondaryButton title={actionTitle} onPress={onActionPress} />
          </View>
          {trailingAction ?? null}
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
  iconCircle: {
    width: ComponentMetrics.avatarLarge,
    height: ComponentMetrics.avatarLarge,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
    alignItems: 'center',
    justifyContent: 'center',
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
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
  actionGrow: {
    flex: 1,
  },
  actionFull: {
    width: '100%',
  },
});
