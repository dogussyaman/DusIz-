import { Ionicons } from '@expo/vector-icons';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { GlassCard } from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { AppError } from '@/core/errorHandling/appError';
import { useDependencies } from '@/di/DependencyProvider';
import {
  formatPlaybackSeconds,
  type TextToSpeechResult,
  type TtsSourceType,
} from '@/services/ai/textToSpeechService';

export interface NarrationAudioPlayerProps {
  text?: string;
  sourceType?: TtsSourceType;
  sourceId?: string;
  title?: string;
}

/**
 * Minimal frosted-glass TTS narration player aligned with DreamGuide's design system.
 * Synthesizes via the authenticated Supabase `text-to-speech` Edge Function (ElevenLabs)
 * and plays audio locally with expo-audio.
 */
export function NarrationAudioPlayer({
  text,
  sourceType,
  sourceId,
  title,
}: NarrationAudioPlayerProps): React.JSX.Element {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { textToSpeechService } = useDependencies();

  const identityKey = `${sourceType ?? ''}:${sourceId ?? ''}:${text?.length ?? 0}`;
  const [activeAudio, setActiveAudio] = useState<{
    identityKey: string;
    result: TextToSpeechResult;
  } | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const pendingAutoPlayRef = useRef(false);
  const requestIdRef = useRef(0);

  const currentResult = activeAudio?.identityKey === identityKey ? activeAudio.result : null;
  const audioSource = currentResult ? { uri: currentResult.audioUri } : null;

  const player = useAudioPlayer(audioSource);
  const playerStatus = useAudioPlayerStatus(player);

  const isPlaying = Boolean(currentResult && playerStatus.playing);
  const duration = currentResult && playerStatus.duration > 0 ? playerStatus.duration : 0;
  const currentTime = currentResult ? Math.min(playerStatus.currentTime, duration || playerStatus.currentTime) : 0;
  const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;
  const isFinished = Boolean(
    currentResult && (playerStatus.didJustFinish || (duration > 0 && currentTime >= duration - 0.25)),
  );
  const isPaused = Boolean(currentResult && !isPlaying && !isFinished && currentTime > 0.1);

  const ensureSpeakerMode = useCallback(async () => {
    try {
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: 'doNotMix',
        shouldRouteThroughEarpiece: false,
      });
    } catch {
      // Non-fatal: continue playback attempt with current audio session.
    }
  }, []);

  // Auto-start playback once a newly loaded audio URI is attached to the player.
  useEffect(() => {
    if (!currentResult || !pendingAutoPlayRef.current) return;
    pendingAutoPlayRef.current = false;
    void ensureSpeakerMode().then(() => {
      player.play();
    });
  }, [currentResult, ensureSpeakerMode, player]);

  // Reset cursor cleanly when playback completes.
  useEffect(() => {
    if (playerStatus.didJustFinish) {
      void player.seekTo(0);
    }
  }, [player, playerStatus.didJustFinish]);

  // Stop audio when switching to another dream or interpretation.
  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      try {
        player.pause();
      } catch {
        // Player may already be released during unmount.
      }
    };
  }, [identityKey, player]);

  const loadAndPlayChunk = useCallback(
    async (chunkIndex: number) => {
      const requestId = ++requestIdRef.current;
      setIsPreparing(true);
      setErrorMessage(null);
      try {
        const result = await textToSpeechService.synthesize({
          text,
          sourceType,
          sourceId,
          chunkIndex,
        });
        if (requestIdRef.current !== requestId) return;
        pendingAutoPlayRef.current = true;
        setActiveAudio({ identityKey, result });
      } catch (error) {
        if (requestIdRef.current !== requestId) return;
        setErrorMessage(
          error instanceof AppError ? error.userMessage : t('tts.errorGeneric'),
        );
      } finally {
        if (requestIdRef.current === requestId) {
          setIsPreparing(false);
        }
      }
    },
    [identityKey, sourceId, sourceType, t, text, textToSpeechService],
  );

  const handlePrimaryPress = useCallback(async () => {
    if (isPreparing) return;

    if (!currentResult) {
      await loadAndPlayChunk(0);
      return;
    }

    if (isPlaying) {
      player.pause();
      return;
    }

    await ensureSpeakerMode();
    if (isFinished) {
      await player.seekTo(0);
    }
    player.play();
  }, [
    currentResult,
    ensureSpeakerMode,
    isFinished,
    isPlaying,
    isPreparing,
    loadAndPlayChunk,
    player,
  ]);

  const handleReplay = useCallback(async () => {
    if (!currentResult || isPreparing) return;
    await ensureSpeakerMode();
    await player.seekTo(0);
    player.play();
  }, [currentResult, ensureSpeakerMode, isPreparing, player]);

  const handleChunkChange = useCallback(
    (nextIndex: number) => {
      if (!currentResult || isPreparing) return;
      if (nextIndex < 0 || nextIndex >= currentResult.totalChunks) return;
      if (playerStatus.playing) {
        player.pause();
      }
      void loadAndPlayChunk(nextIndex);
    },
    [currentResult, isPreparing, loadAndPlayChunk, player, playerStatus.playing],
  );

  const primaryLabel = isPreparing
    ? t('tts.preparing')
    : isPlaying
      ? t('tts.pause')
      : isPaused
        ? t('tts.resume')
        : isFinished
          ? t('tts.replay')
          : t('tts.listen');

  const primaryIcon: keyof typeof Ionicons.glyphMap = isPlaying
    ? 'pause'
    : isFinished
      ? 'refresh'
      : 'play';

  return (
    <GlassCard padding={SpacingTokens.md}>
      <View style={styles.container}>
        <View style={styles.topRow}>
          <Pressable
            onPress={() => void handlePrimaryPress()}
            disabled={isPreparing}
            accessibilityRole="button"
            accessibilityLabel={primaryLabel}
            style={({ pressed }) => [
              styles.playButton,
              {
                backgroundColor: theme.colors.primaryAccent,
                opacity: isPreparing ? 0.72 : pressed ? 0.85 : 1,
              },
            ]}
          >
            {isPreparing ? (
              <ActivityIndicator size="small" color={theme.colors.onAccent} />
            ) : (
              <Ionicons
                name={primaryIcon}
                size={18}
                color={theme.colors.onAccent}
                style={primaryIcon === 'play' ? styles.playIconOffset : undefined}
              />
            )}
          </Pressable>

          <View style={styles.meta}>
            <View style={styles.titleRow}>
              <Text style={[TypographyTokens.subheadline, styles.titleText, { color: theme.colors.primaryText }]}>
                {title ?? t('tts.title')}
              </Text>
              {currentResult?.cached ? (
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: theme.colors.softLavenderSurface },
                  ]}
                >
                  <Text style={[TypographyTokens.badge, { color: theme.colors.primaryAccent }]}>
                    {t('tts.cachedBadge')}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
              {isPreparing
                ? t('tts.preparing')
                : isPlaying
                  ? t('tts.playing')
                  : isPaused
                    ? t('tts.paused')
                    : primaryLabel}
            </Text>
          </View>

          {currentResult && (isPlaying || isPaused) ? (
            <Pressable
              onPress={() => void handleReplay()}
              disabled={isPreparing}
              accessibilityRole="button"
              accessibilityLabel={t('tts.replay')}
              hitSlop={8}
              style={({ pressed }) => [
                styles.secondaryIconBtn,
                {
                  borderColor: theme.colors.subtleBorder,
                  backgroundColor: theme.colors.elevatedSurface,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <Ionicons
                name="refresh-outline"
                size={16}
                color={theme.colors.primaryAccent}
              />
            </Pressable>
          ) : null}
        </View>

        {currentResult ? (
          <View style={styles.progressSection}>
            <View
              style={[
                styles.progressTrack,
                { backgroundColor: theme.colors.subtleBorder },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.round(progress * 100)}%`,
                    backgroundColor: theme.colors.primaryAccent,
                  },
                ]}
              />
            </View>
            <View style={styles.timeRow}>
              <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
                {formatPlaybackSeconds(currentTime)}
              </Text>
              <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
                {formatPlaybackSeconds(duration)}
              </Text>
            </View>
          </View>
        ) : null}

        {currentResult && currentResult.totalChunks > 1 ? (
          <View
            style={[
              styles.chunkRow,
              { borderColor: theme.colors.subtleBorder },
            ]}
          >
            <Pressable
              onPress={() => handleChunkChange(currentResult.chunkIndex - 1)}
              disabled={isPreparing || currentResult.chunkIndex <= 0}
              accessibilityRole="button"
              hitSlop={8}
            >
              <Text
                style={[
                  TypographyTokens.caption,
                  {
                    color:
                      currentResult.chunkIndex <= 0
                        ? theme.colors.mutedText
                        : theme.colors.primaryAccent,
                  },
                ]}
              >
                {t('tts.prevPart')}
              </Text>
            </Pressable>
            <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
              {t('tts.partLabel', {
                current: currentResult.chunkIndex + 1,
                total: currentResult.totalChunks,
              })}
            </Text>
            <Pressable
              onPress={() => handleChunkChange(currentResult.chunkIndex + 1)}
              disabled={
                isPreparing || currentResult.chunkIndex >= currentResult.totalChunks - 1
              }
              accessibilityRole="button"
              hitSlop={8}
            >
              <Text
                style={[
                  TypographyTokens.caption,
                  {
                    color:
                      currentResult.chunkIndex >= currentResult.totalChunks - 1
                        ? theme.colors.mutedText
                        : theme.colors.primaryAccent,
                  },
                ]}
              >
                {t('tts.nextPart')}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {errorMessage ? (
          <Text
            accessibilityLiveRegion="polite"
            style={[TypographyTokens.footnote, { color: theme.colors.error }]}
          >
            {errorMessage}
          </Text>
        ) : null}
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SpacingTokens.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  playButton: {
    width: 40,
    height: 40,
    borderRadius: RadiusTokens.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIconOffset: {
    marginLeft: 2,
  },
  meta: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
    flexWrap: 'wrap',
  },
  titleText: {
    fontWeight: '600',
  },
  badge: {
    borderRadius: RadiusTokens.pill,
    paddingHorizontal: SpacingTokens.xs + 2,
    paddingVertical: 2,
  },
  secondaryIconBtn: {
    width: 34,
    height: 34,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressSection: {
    gap: 4,
  },
  progressTrack: {
    height: 5,
    borderRadius: RadiusTokens.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RadiusTokens.pill,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  chunkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: SpacingTokens.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
