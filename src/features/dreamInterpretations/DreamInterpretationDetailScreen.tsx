import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  EmptyStateView,
  ErrorStateView,
  GlassCard,
  ScreenBackground,
} from '@/core/designSystem/components';
import { ComponentMetrics, RadiusTokens, SpacingTokens } from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { useDependencies } from '@/di/DependencyProvider';
import type { DreamInterpretation } from '@/domain/models/dreamInterpretation';
import { NarrationAudioPlayer } from '@/features/tts/NarrationAudioPlayer';
import { formatInterpretationParagraphs } from './interpretationFormatting';

const BASE_READING_FONT_SIZE = 17;
const MIN_READING_FONT_SIZE = 15;
const MAX_READING_FONT_SIZE = 23;

export function DreamInterpretationDetailScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? params.id : undefined;
  const { dreamInterpretationRepository } = useDependencies();
  const [detailState, setDetailState] = useState<{
    id: string;
    interpretation: DreamInterpretation | null;
    isLoading: boolean;
    hasError: boolean;
    notFound: boolean;
  } | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [readingFontSize, setReadingFontSize] = useState(BASE_READING_FONT_SIZE);
  const isCurrentDetail = Boolean(id && detailState?.id === id);
  const interpretation = isCurrentDetail ? detailState?.interpretation ?? null : null;
  const paragraphs = interpretation
    ? formatInterpretationParagraphs(interpretation.content)
    : [];
  const readingMinutes = Math.max(
    1,
    Math.ceil(
      paragraphs.join(' ').split(/\s+/).filter(Boolean).length / 220,
    ),
  );
  const isLoading = Boolean(id) && (!isCurrentDetail || Boolean(detailState?.isLoading));
  const hasError = isCurrentDetail && Boolean(detailState?.hasError);
  const notFound = !id || (isCurrentDetail && Boolean(detailState?.notFound));

  const retryFetch = () => {
    if (!id) return;
    setDetailState({
      id,
      interpretation: null,
      isLoading: true,
      hasError: false,
      notFound: false,
    });
    setRetryCount((count) => count + 1);
  };

  useEffect(() => {
    let cancelled = false;
    if (!id) return () => {
      cancelled = true;
    };

    void dreamInterpretationRepository
      .fetchById(id)
      .then((result) => {
        if (cancelled) return;
        setDetailState({
          id,
          interpretation: result,
          isLoading: false,
          hasError: false,
          notFound: !result,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setDetailState({
            id,
            interpretation: null,
            isLoading: false,
            hasError: true,
            notFound: false,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [dreamInterpretationRepository, id, retryCount]);

  const openSource = async () => {
    if (!interpretation?.sourceUrl.startsWith('https://')) return;
    try {
      await Linking.openURL(interpretation.sourceUrl);
    } catch {
      Alert.alert(
        t('interpretations.sourceLinkErrorTitle'),
        t('interpretations.sourceLinkErrorMessage'),
      );
    }
  };

  return (
    <ScreenBackground>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + SpacingTokens.xl },
        ]}
      >
        {isLoading ? (
          <GlassCard>
            <View style={styles.loading}>
              <ActivityIndicator size="large" color={theme.colors.primaryAccent} />
              <Text style={[TypographyTokens.footnote, { color: theme.colors.secondaryText }]}>
                {t('common.loading')}
              </Text>
            </View>
          </GlassCard>
        ) : hasError ? (
          <GlassCard>
            <ErrorStateView
              title={t('interpretations.detailErrorTitle')}
              message={t('interpretations.errorMessage')}
              retryTitle={t('common.retry')}
              onRetry={retryFetch}
            />
          </GlassCard>
        ) : notFound || !interpretation ? (
          <GlassCard>
            <EmptyStateView
              icon="document-text-outline"
              title={t('interpretations.notFoundTitle')}
              message={t('interpretations.notFoundMessage')}
            />
          </GlassCard>
        ) : (
          <>
            <GlassCard>
              <View style={styles.detail}>
                {interpretation.isCrossReference ? (
                  <Text
                    style={[
                      TypographyTokens.badge,
                      { color: theme.colors.primaryAccent },
                    ]}
                  >
                    {t('interpretations.crossReference')}
                  </Text>
                ) : null}
                <Text style={[TypographyTokens.title2, { color: theme.colors.primaryText }]}>
                  {interpretation.question}
                </Text>
                <View
                  style={[
                    styles.readingToolbar,
                    { borderColor: theme.colors.subtleBorder },
                  ]}
                >
                  <Text
                    style={[
                      TypographyTokens.caption,
                      { color: theme.colors.mutedText },
                    ]}
                  >
                    {t('interpretations.readingTime', { minutes: readingMinutes })}
                  </Text>
                  <View style={styles.fontControls}>
                    <Pressable
                      onPress={() =>
                        setReadingFontSize((size) =>
                          Math.max(MIN_READING_FONT_SIZE, size - 2),
                        )
                      }
                      disabled={readingFontSize <= MIN_READING_FONT_SIZE}
                      accessibilityRole="button"
                      accessibilityLabel={t('interpretations.decreaseText')}
                      hitSlop={8}
                    >
                      <Text
                        style={[
                          TypographyTokens.subheadline,
                          {
                            color:
                              readingFontSize <= MIN_READING_FONT_SIZE
                                ? theme.colors.mutedText
                                : theme.colors.primaryAccent,
                          },
                        ]}
                      >
                        A−
                      </Text>
                    </Pressable>
                    <Text
                      style={[
                        TypographyTokens.caption,
                        { color: theme.colors.secondaryText },
                      ]}
                    >
                      {t('interpretations.textSize')}
                    </Text>
                    <Pressable
                      onPress={() =>
                        setReadingFontSize((size) =>
                          Math.min(MAX_READING_FONT_SIZE, size + 2),
                        )
                      }
                      disabled={readingFontSize >= MAX_READING_FONT_SIZE}
                      accessibilityRole="button"
                      accessibilityLabel={t('interpretations.increaseText')}
                      hitSlop={8}
                    >
                      <Text
                        style={[
                          TypographyTokens.subheadline,
                          {
                            color:
                              readingFontSize >= MAX_READING_FONT_SIZE
                                ? theme.colors.mutedText
                                : theme.colors.primaryAccent,
                          },
                        ]}
                      >
                        A+
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </GlassCard>

            <NarrationAudioPlayer
              sourceType="dream_interpretation"
              sourceId={interpretation.id}
            />

            <View
              style={[
                styles.readingSurface,
                {
                  backgroundColor: theme.colors.cardBackground,
                  borderColor: theme.colors.glassBorder,
                },
              ]}
            >
              <View style={styles.paragraphs}>
                {paragraphs.map((paragraph, index) => (
                  <Text
                    key={`${index}-${paragraph.slice(0, 20)}`}
                    style={[
                      TypographyTokens.body,
                      styles.paragraph,
                      {
                        color: theme.colors.primaryText,
                        fontSize: readingFontSize,
                        lineHeight: Math.round(readingFontSize * 1.7),
                      },
                    ]}
                  >
                    {paragraph}
                  </Text>
                ))}
              </View>
            </View>

            <GlassCard>
              <View style={styles.sourceCard}>
                <View style={styles.sourceHeading}>
                  <Ionicons
                    name="book-outline"
                    size={ComponentMetrics.iconSizeSmall}
                    color={theme.colors.primaryAccent}
                  />
                  <Text
                    style={[
                      TypographyTokens.subheadline,
                      { color: theme.colors.primaryText },
                    ]}
                  >
                    {t('interpretations.sourceLabel')}
                  </Text>
                </View>
                <Text style={[TypographyTokens.footnote, { color: theme.colors.secondaryText }]}>
                  {interpretation.sourceName}
                </Text>
                {interpretation.sourceUrl.startsWith('https://') ? (
                  <Pressable
                    onPress={() => void openSource()}
                    accessibilityRole="link"
                    style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })}
                  >
                    <Text
                      style={[
                        TypographyTokens.footnote,
                        { color: theme.colors.primaryAccent },
                      ]}
                    >
                      {t('interpretations.viewSource')}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </GlassCard>
          </>
        )}

        <Text
          style={[
            TypographyTokens.caption,
            styles.disclaimer,
            { color: theme.colors.mutedText },
          ]}
        >
          {t('interpretations.disclaimer')}
        </Text>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: SpacingTokens.md,
    gap: SpacingTokens.md,
  },
  detail: {
    gap: SpacingTokens.md,
  },
  readingToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SpacingTokens.sm,
    paddingVertical: SpacingTokens.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  fontControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  readingSurface: {
    width: '100%',
    borderRadius: RadiusTokens.xl,
    borderWidth: ComponentMetrics.borderWidth,
    padding: SpacingTokens.lg,
  },
  paragraphs: {
    gap: SpacingTokens.md,
  },
  paragraph: {
    letterSpacing: 0.1,
  },
  loading: {
    minHeight: 180,
    justifyContent: 'center',
    alignItems: 'center',
    gap: SpacingTokens.md,
  },
  sourceCard: {
    gap: SpacingTokens.sm,
  },
  sourceHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
  disclaimer: {
    textAlign: 'center',
    paddingHorizontal: SpacingTokens.sm,
  },
});
