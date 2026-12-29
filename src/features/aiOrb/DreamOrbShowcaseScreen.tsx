import { Ionicons } from '@expo/vector-icons';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
  type RecordingOptions,
} from 'expo-audio';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  DreamOrb,
  GlassCard,
  GlassSegmentedTabs,
  PrimaryButton,
  ScreenBackground,
  SecondaryButton,
  type DreamOrbState,
} from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { AppError } from '@/core/errorHandling/appError';
import { useDependencies } from '@/di/DependencyProvider';
import { useDreamDraft } from '@/features/dreamEntry/DreamDraftContext';
import {
  formatDurationMillis,
  normalizeMeteringDb,
} from '@/services/ai/speechToTextService';

const ORB_STATES: DreamOrbState[] = ['idle', 'listening', 'analyzing', 'complete'];

const RECORDING_OPTIONS: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  isMeteringEnabled: true,
};

function parseInitialState(raw?: string): DreamOrbState {
  if (raw === 'listening' || raw === 'analyzing' || raw === 'complete' || raw === 'idle') {
    return raw;
  }
  return 'listening';
}

export function DreamOrbShowcaseScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ mode?: string }>();
  const { speechToTextService } = useDependencies();
  const { setDraft } = useDreamDraft();

  const [orbState, setOrbState] = useState<DreamOrbState>(() =>
    parseInitialState(typeof params.mode === 'string' ? params.mode : undefined),
  );
  const [lastRecordingUri, setLastRecordingUri] = useState<string | null>(null);
  const [lastDurationMs, setLastDurationMs] = useState(0);
  const [transcriptText, setTranscriptText] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isCheckingStt, setIsCheckingStt] = useState(false);

  const recorder = useAudioRecorder(RECORDING_OPTIONS);
  const recorderState = useAudioRecorderState(recorder, 90);
  const isRecording = recorderState.isRecording;

  const player = useAudioPlayer(lastRecordingUri ? { uri: lastRecordingUri } : null);
  const playerStatus = useAudioPlayerStatus(player);

  const displayedOrbState: DreamOrbState = isRecording ? 'listening' : orbState;

  const liveAudioLevel = isRecording
    ? normalizeMeteringDb(recorderState.metering)
    : undefined;

  // Reset playback cursor cleanly when playback finishes
  useEffect(() => {
    if (playerStatus.didJustFinish) {
      void player.seekTo(0);
    }
  }, [player, playerStatus.didJustFinish]);

  const handleStartRecording = useCallback(async () => {
    setStatusMessage(null);
    setTranscriptText(null);
    try {
      if (playerStatus.playing) {
        player.pause();
      }
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          t('orb.micPermissionTitle'),
          t('orb.micPermissionMessage'),
        );
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: 'doNotMix',
        shouldRouteThroughEarpiece: false,
      });

      await recorder.prepareToRecordAsync();
      recorder.record();
      setOrbState('listening');
    } catch {
      setStatusMessage(t('orb.recordingErrorMessage'));
    }
  }, [player, playerStatus.playing, recorder, t]);

  const handleStopRecording = useCallback(async () => {
    try {
      const capturedDuration = recorderState.durationMillis;
      await recorder.stop();

      // Switch session back to speaker playback so user hears the clip clearly
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: 'doNotMix',
        shouldRouteThroughEarpiece: false,
      });

      const uri = recorder.uri;
      if (uri) {
        setLastRecordingUri(uri);
        setLastDurationMs(capturedDuration);
        setOrbState('complete');
        setStatusMessage(t('orb.recordingSavedNotice'));
      }
    } catch {
      setStatusMessage(t('orb.recordingErrorMessage'));
    }
  }, [recorder, recorderState.durationMillis, t]);

  const handleTogglePlayback = useCallback(() => {
    if (!lastRecordingUri) {
      return;
    }
    if (playerStatus.playing) {
      player.pause();
    } else {
      if (playerStatus.duration > 0 && playerStatus.currentTime >= playerStatus.duration - 0.1) {
        void player.seekTo(0);
      }
      player.play();
    }
  }, [lastRecordingUri, player, playerStatus.currentTime, playerStatus.duration, playerStatus.playing]);

  const handleTranscribeCheck = useCallback(async () => {
    if (!lastRecordingUri) {
      return;
    }
    setIsCheckingStt(true);
    setStatusMessage(null);
    setOrbState('analyzing');
    try {
      const result = await speechToTextService.transcribeDreamAudio(
        lastRecordingUri,
        'tr-TR',
      );
      setTranscriptText(result.text);
      setOrbState('complete');
      setStatusMessage('Ses kaydın Türkçe metne çevrildi. Aşağıdan kontrol edip rüya günlüğüne aktarabilirsin.');
    } catch (error) {
      setOrbState('complete');
      setStatusMessage(
        error instanceof AppError ? error.userMessage : t('orb.sttBackendRequired'),
      );
    } finally {
      setIsCheckingStt(false);
    }
  }, [lastRecordingUri, speechToTextService, t]);

  const handleUseTranscript = useCallback(() => {
    if (!transcriptText) {
      return;
    }
    setDraft((prev) => ({
      ...prev,
      content: prev.content.trim()
        ? `${prev.content.trim()}\n\n${transcriptText}`
        : transcriptText,
    }));
    router.push('/entry');
  }, [router, setDraft, transcriptText]);

  const levelPercent = Math.round((liveAudioLevel ?? 0) * 100);

  return (
    <ScreenBackground>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.container,
          { paddingBottom: insets.bottom + SpacingTokens.xl },
        ]}
      >
        <View
          style={[
            styles.noticePill,
            {
              backgroundColor: theme.colors.cardBackground,
              borderColor: theme.colors.subtleBorder,
            },
          ]}
        >
          <Ionicons
            name={isRecording ? 'radio-outline' : 'mic-outline'}
            size={14}
            color={isRecording ? theme.colors.coralAccent : theme.colors.primaryAccent}
          />
          <Text
            style={[
              TypographyTokens.caption,
              styles.centered,
              { color: theme.colors.secondaryText },
            ]}
          >
            {isRecording
              ? t('orb.recordingActiveBadge', {
                  duration: formatDurationMillis(recorderState.durationMillis),
                })
              : t('orb.previewBadge')}
          </Text>
        </View>

        <View style={styles.orbCenter}>
          <DreamOrb
            state={displayedOrbState}
            size={210}
            audioLevel={liveAudioLevel}
            label={
              isRecording
                ? t('orb.liveListeningLabel')
                : t(`orb.states.${displayedOrbState}.label`)
            }
            sublabel={
              isRecording
                ? t('orb.liveListeningSublabel')
                : t(`orb.states.${displayedOrbState}.sublabel`)
            }
          />

          {isRecording ? (
            <View style={styles.meterWrap}>
              <View style={styles.meterHeader}>
                <Text style={[TypographyTokens.badge, { color: theme.colors.mutedText }]}>
                  {t('orb.micLevelLabel')}
                </Text>
                <Text style={[TypographyTokens.badge, { color: theme.colors.primaryAccent }]}>
                  {levelPercent}%
                </Text>
              </View>
              <View
                style={[
                  styles.meterTrack,
                  { backgroundColor: theme.colors.subtleBorder },
                ]}
              >
                <View
                  style={[
                    styles.meterFill,
                    {
                      width: `${Math.max(4, levelPercent)}%`,
                      backgroundColor:
                        levelPercent > 65
                          ? theme.colors.coralAccent
                          : theme.colors.primaryAccent,
                    },
                  ]}
                />
              </View>
            </View>
          ) : null}
        </View>

        {lastRecordingUri && !isRecording ? (
          <GlassCard padding={SpacingTokens.sm}>
            <View style={styles.clipCard}>
              <View style={styles.clipTopRow}>
                <Pressable
                  onPress={handleTogglePlayback}
                  accessibilityRole="button"
                  style={[
                    styles.playButton,
                    { backgroundColor: theme.colors.darkPill },
                  ]}
                >
                  <Ionicons
                    name={playerStatus.playing ? 'pause' : 'play'}
                    size={18}
                    color={theme.colors.onDarkPill}
                  />
                </Pressable>
                <View style={styles.clipMeta}>
                  <Text
                    style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}
                  >
                    {t('orb.recordedClipTitle')}
                  </Text>
                  <Text
                    style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}
                  >
                    {formatDurationMillis(lastDurationMs)} • tr-TR
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    if (playerStatus.playing) {
                      player.pause();
                    }
                    setLastRecordingUri(null);
                    setLastDurationMs(0);
                    setTranscriptText(null);
                    setStatusMessage(null);
                    setOrbState('idle');
                  }}
                  accessibilityRole="button"
                  hitSlop={8}
                >
                  <Ionicons
                    name="trash-outline"
                    size={ComponentMetrics.iconSizeMedium}
                    color={theme.colors.mutedText}
                  />
                </Pressable>
              </View>

              <SecondaryButton
                title={isCheckingStt ? 'Metne çevriliyor...' : t('orb.checkTranscriptionButton')}
                icon="text-outline"
                disabled={isCheckingStt}
                onPress={() => void handleTranscribeCheck()}
              />
            </View>
          </GlassCard>
        ) : null}

        {transcriptText ? (
          <GlassCard padding={SpacingTokens.sm}>
            <View style={styles.clipCard}>
              <Text style={[TypographyTokens.caption, { color: theme.colors.primaryAccent }]}>
                Metne Çevrilen Rüya
              </Text>
              <Text style={[TypographyTokens.body, { color: theme.colors.primaryText }]}>
                {transcriptText}
              </Text>
              <PrimaryButton
                title="Rüya Günlüğüne Aktar"
                icon="create-outline"
                onPress={handleUseTranscript}
              />
            </View>
          </GlassCard>
        ) : null}

        {statusMessage ? (
          <GlassCard padding={SpacingTokens.sm}>
            <Text style={[TypographyTokens.footnote, { color: theme.colors.secondaryText }]}>
              {statusMessage}
            </Text>
          </GlassCard>
        ) : null}

        <View style={styles.controls}>
          <PrimaryButton
            title={isRecording ? t('orb.stopRecording') : t('orb.startRecording')}
            icon={isRecording ? 'stop-circle-outline' : 'mic-outline'}
            onPress={() =>
              void (isRecording ? handleStopRecording() : handleStartRecording())
            }
          />

          <GlassSegmentedTabs
            items={ORB_STATES.map((item) => ({
              key: item,
              label: t(`orb.states.${item}.tab`),
            }))}
            value={displayedOrbState}
            onChange={(next) => {
              if (!isRecording) {
                setOrbState(next);
              }
            }}
          />

          <SecondaryButton
            title={t('home.goToDreamEntry')}
            onPress={() => router.push('/entry')}
          />
        </View>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: SpacingTokens.md,
    paddingTop: SpacingTokens.md,
    justifyContent: 'space-between',
    gap: SpacingTokens.md,
  },
  noticePill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xxs + 2,
    paddingHorizontal: SpacingTokens.md,
    paddingVertical: SpacingTokens.xs,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
  },
  orbCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: SpacingTokens.md,
    paddingVertical: SpacingTokens.xs,
  },
  meterWrap: {
    width: '100%',
    maxWidth: 260,
    gap: 4,
  },
  meterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  meterTrack: {
    height: 8,
    borderRadius: RadiusTokens.pill,
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    borderRadius: RadiusTokens.pill,
  },
  clipCard: {
    gap: SpacingTokens.sm,
  },
  clipTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  playButton: {
    width: 42,
    height: 42,
    borderRadius: RadiusTokens.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clipMeta: {
    flex: 1,
    gap: 1,
  },
  controls: {
    gap: SpacingTokens.sm,
  },
  centered: {
    textAlign: 'center',
  },
});
