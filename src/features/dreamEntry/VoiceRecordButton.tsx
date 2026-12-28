import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';
import {
  ComponentMetrics,
  RadiusTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';

export type VoiceRecordButtonVariant = 'default' | 'circle' | 'inline' | 'prompt';

export interface VoiceRecordButtonProps {
  variant?: VoiceRecordButtonVariant;
  /** Kept for compatibility with callers; navigates to the real microphone listening screen. */
  onFallbackWrite?: () => void;
}

/**
 * Compact voice-recording trigger placed beside "Rüyamı Yaz" actions.
 * Opens the interactive AI Orb screen with real expo-audio microphone capture and playback.
 */
export function VoiceRecordButton({
  variant = 'default',
}: VoiceRecordButtonProps): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const { t } = useTranslation();

  const handlePress = () => {
    router.push({ pathname: '/orb-preview', params: { mode: 'listening' } });
  };

  const dimensionStyle =
    variant === 'circle'
      ? styles.circle
      : variant === 'inline'
        ? styles.inline
        : variant === 'prompt'
          ? styles.prompt
          : styles.default;

  const iconSize =
    variant === 'inline'
      ? 16
      : variant === 'prompt'
        ? 18
        : ComponentMetrics.iconSizeMedium;

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={t('dreamEntry.voiceButtonLabel')}
      hitSlop={variant === 'inline' ? 6 : 0}
      style={({ pressed }) => [
        styles.base,
        dimensionStyle,
        {
          backgroundColor: theme.colors.elevatedSurface,
          borderColor: theme.colors.subtleBorder,
          shadowColor: theme.colors.shadowColor,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Ionicons name="mic-outline" size={iconSize} color={theme.colors.primaryAccent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  default: {
    width: 56,
    height: ComponentMetrics.buttonHeight,
  },
  circle: {
    width: 48,
    height: 48,
  },
  inline: {
    width: 34,
    height: 34,
  },
  prompt: {
    width: 40,
    height: 40,
  },
});
