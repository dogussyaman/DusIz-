import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppError } from '@/core/errorHandling/appError';
import { AppConstants } from '@/core/constants/appConstants';
import { DreamAssets } from '@/core/designSystem/assets';
import { EmptyStateView, GlassCard } from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { formatMediumDate } from '@/core/utilities/dateFormatting';
import { useDependencies } from '@/di/DependencyProvider';
import type { DreamAnalysis } from '@/domain/models';
import { useDreams } from '@/features/dreams/DreamsContext';
import { VoiceRecordButton } from '@/features/dreamEntry/VoiceRecordButton';

const SAMPLE_SYMBOLS = ['ocean', 'sky', 'birds', 'sunset'] as const;
const PREVIEW_SAMPLE_DATE = new Date('2026-12-27T12:00:00Z');
const TEMPLATE_THEMES = [
  { key: 'freedom', percent: 78, tone: 'primary' as const },
  { key: 'calm', percent: 64, tone: 'success' as const },
  { key: 'curiosity', percent: 48, tone: 'gold' as const },
];
const TEMPLATE_SYMBOL_MEANINGS = [
  { key: 'ocean', icon: 'water-outline' as const },
  { key: 'sky', icon: 'cloud-outline' as const },
  { key: 'birds', icon: 'navigate-outline' as const },
];
const TEMPLATE_PROMPTS = ['p1', 'p2', 'p3'] as const;

export function DreamAnalysisScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ dreamId?: string }>();
  const dreamId = typeof params.dreamId === 'string' ? params.dreamId : undefined;
  const { dreamAnalysisRepository, dreamAnalysisService } = useDependencies();
  const { getDreamById, toggleFavorite, deleteDream } = useDreams();
  const foundDream = dreamId ? getDreamById(dreamId) : undefined;
  const isPreviewMode = dreamId === 'preview' || Boolean(foundDream?.id.startsWith('demo-'));
  const dream = !isPreviewMode ? foundDream : undefined;
  const currentDreamId = dream?.id;
  const [analysisState, setAnalysisState] = useState<{
    dreamId: string | null;
    analysis: DreamAnalysis | null;
    isLoading: boolean;
    error: string | null;
  }>({ dreamId: null, analysis: null, isLoading: true, error: null });
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!currentDreamId) return () => {
      cancelled = true;
    };
    void dreamAnalysisRepository
      .fetchAnalysis(currentDreamId)
      .then((savedAnalysis) => {
        if (!cancelled) {
          setAnalysisState({
            dreamId: currentDreamId,
            analysis: savedAnalysis,
            isLoading: false,
            error: null,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAnalysisState({
            dreamId: currentDreamId,
            analysis: null,
            isLoading: false,
            error: AppError.unknown().userMessage,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentDreamId, dreamAnalysisRepository]);

  const isCurrentDreamAnalysis = analysisState.dreamId === currentDreamId;
  const analysis = isCurrentDreamAnalysis ? analysisState.analysis : null;
  const isLoadingAnalysis =
    Boolean(currentDreamId) &&
    (!isCurrentDreamAnalysis || analysisState.isLoading);
  const analysisError = isCurrentDreamAnalysis ? analysisState.error : null;

  const handleAnalyze = async () => {
    if (!dream || isAnalyzing) return;
    setIsAnalyzing(true);
    setAnalysisState((previous) => ({
      dreamId: dream.id,
      analysis: previous.dreamId === dream.id ? previous.analysis : null,
      isLoading: false,
      error: null,
    }));
    try {
      const savedAnalysis = await dreamAnalysisService.analyze(dream);
      setAnalysisState({
        dreamId: dream.id,
        analysis: savedAnalysis,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      setAnalysisState((previous) => ({
        dreamId: dream.id,
        analysis: previous.dreamId === dream.id ? previous.analysis : null,
        isLoading: false,
        error: error instanceof AppError ? error.userMessage : AppError.unknown().userMessage,
      }));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDelete = () => {
    if (!dream) {
      return;
    }
    Alert.alert(
      t('analysis.deleteConfirmTitle'),
      t('analysis.deleteConfirmMessage'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('analysis.deleteButton'),
          style: 'destructive',
          onPress: () => {
            void deleteDream(dream.id).then(() => {
              router.back();
            });
          },
        },
      ],
    );
  };

  if (!isPreviewMode && !dream) {
    return (
      <View style={[styles.root, { backgroundColor: theme.colors.primaryBackground }]}>
        <Image
          source={DreamAssets.skyWhale}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={[theme.colors.heroGradientMid, theme.colors.heroGradientBottom]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.emptyWrap}>
          <GlassCard>
            <EmptyStateView
              icon="document-text-outline"
              title={t('analysis.notFoundTitle')}
              message={t('analysis.notFoundMessage')}
              actionTitle={t('favorites.goToDreams')}
              onActionPress={() => router.replace('/history')}
            />
          </GlassCard>
        </View>
      </View>
    );
  }

  const displayDate = formatMediumDate(
    dream ? new Date(dream.createdAt) : PREVIEW_SAMPLE_DATE,
  );
  const wasEdited = Boolean(dream && dream.updatedAt !== dream.createdAt);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.primaryBackground }]}>
      <Image
        source={DreamAssets.skyWhale}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[
          theme.colors.primaryBackground,
          theme.colors.heroGradientTop,
          theme.colors.heroGradientMid,
          theme.colors.heroGradientBottom,
        ]}
        locations={[0, 0.30, 0.62, 1]}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + SpacingTokens.xxxl + SpacingTokens.xxl },
        ]}
      >
        <View style={styles.titleBlock}>
          {isPreviewMode ? (
            <View
              style={[
                styles.previewBadge,
                { backgroundColor: theme.colors.elevatedSurface },
              ]}
            >
              <Text style={[TypographyTokens.badge, { color: theme.colors.primaryAccent }]}>
                {t('analysis.previewBadge')}
              </Text>
            </View>
          ) : null}
          <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
            {wasEdited && dream
              ? `${displayDate} · ${t('analysis.editedLabel')}`
              : displayDate}
          </Text>
          <Text
            style={[
              TypographyTokens.title1,
              styles.centered,
              { color: theme.colors.primaryText },
            ]}
          >
            {dream ? dream.title : t('analysis.sampleTitle')}
          </Text>
        </View>

        <View style={styles.artSpacer} />

        <GlassCard>
          <View style={styles.details}>
            <View style={styles.group}>
              <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
                {t('analysis.feelingLabel')}
              </Text>
              <Text style={[TypographyTokens.bodyEmphasis, { color: theme.colors.primaryText }]}>
                {dream?.mood ? t(`mood.${dream.mood}`) : t('analysis.sampleFeeling')}
              </Text>
            </View>

            {dream ? (
              <View style={styles.group}>
                <Text
                  style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}
                >
                  {t('analysis.dreamContentLabel')}
                </Text>
                <Text style={[TypographyTokens.body, { color: theme.colors.primaryText }]}>
                  {dream.content}
                </Text>
              </View>
            ) : (
              <View style={styles.group}>
                <Text
                  style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}
                >
                  {t('analysis.symbolsLabel')}
                </Text>
                <View style={styles.chipRow}>
                  {SAMPLE_SYMBOLS.map((sym) => (
                    <View
                      key={sym}
                      style={[
                        styles.symbolChip,
                        {
                          backgroundColor: theme.colors.elevatedSurface,
                          borderColor: theme.colors.subtleBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[TypographyTokens.caption, { color: theme.colors.primaryText }]}
                      >
                        {t(`analysis.symbol.${sym}`)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.group}>
              <View style={styles.sectionTitleRow}>
                <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
                  {t('analysis.interpretationLabel')}
                </Text>
                <View
                  style={[
                    styles.templatePill,
                    {
                      backgroundColor: theme.colors.softLavenderSurface,
                    },
                  ]}
                >
                  <Text
                    style={[TypographyTokens.badge, { color: theme.colors.primaryAccent }]}
                  >
                    {t(dream ? 'analysis.generatedBadge' : 'analysis.template.badge')}
                  </Text>
                </View>
              </View>
              {dream ? (
                <View style={styles.group}>
                  {analysisError ? (
                    <Text
                      accessibilityLiveRegion="polite"
                      style={[TypographyTokens.subheadline, { color: theme.colors.error }]}
                    >
                      {analysisError}
                    </Text>
                  ) : null}
                  {isLoadingAnalysis && !analysis ? (
                    <View style={styles.analysisLoading}>
                      <ActivityIndicator color={theme.colors.primaryAccent} />
                      <Text
                        style={[
                          TypographyTokens.subheadline,
                          { color: theme.colors.secondaryText },
                        ]}
                      >
                        {t('analysis.loading')}
                      </Text>
                    </View>
                  ) : null}
                  {analysis ? (
                    <>
                      <View style={styles.templateSection}>
                        <Text
                          style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}
                        >
                          {t('analysis.template.summaryTitle')}
                        </Text>
                        <Text
                          style={[
                            TypographyTokens.subheadline,
                            { color: theme.colors.secondaryText },
                          ]}
                        >
                          {analysis.summary}
                        </Text>
                      </View>

                      {analysis.symbols.length ? (
                        <View style={styles.templateSection}>
                          <Text
                            style={[
                              TypographyTokens.headline,
                              { color: theme.colors.primaryText },
                            ]}
                          >
                            {t('analysis.template.symbolsTitle')}
                          </Text>
                          <View style={styles.symbolInsightList}>
                            {analysis.symbols.map((symbol) => (
                              <View
                                key={symbol.id}
                                style={[
                                  styles.symbolInsightCard,
                                  {
                                    backgroundColor: theme.colors.elevatedSurface,
                                    borderColor: theme.colors.subtleBorder,
                                  },
                                ]}
                              >
                                <Ionicons
                                  name="sparkles-outline"
                                  size={ComponentMetrics.iconSizeSmall}
                                  color={theme.colors.primaryAccent}
                                />
                                <View style={styles.symbolInsightText}>
                                  <Text
                                    style={[
                                      TypographyTokens.caption,
                                      { color: theme.colors.primaryText },
                                    ]}
                                  >
                                    {symbol.name}
                                  </Text>
                                  <Text
                                    style={[
                                      TypographyTokens.footnote,
                                      { color: theme.colors.secondaryText },
                                    ]}
                                  >
                                    {symbol.explanation}
                                  </Text>
                                </View>
                              </View>
                            ))}
                          </View>
                        </View>
                      ) : null}

                      {analysis.emotionalThemes.length ? (
                        <View style={styles.templateSection}>
                          <Text
                            style={[
                              TypographyTokens.headline,
                              { color: theme.colors.primaryText },
                            ]}
                          >
                            {t('analysis.template.themesTitle')}
                          </Text>
                          <View style={styles.chipRow}>
                            {analysis.emotionalThemes.map((themeLabel, index) => (
                              <View
                                key={`${themeLabel}-${index}`}
                                style={[
                                  styles.symbolChip,
                                  {
                                    backgroundColor: theme.colors.elevatedSurface,
                                    borderColor: theme.colors.subtleBorder,
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    TypographyTokens.caption,
                                    { color: theme.colors.primaryText },
                                  ]}
                                >
                                  {themeLabel}
                                </Text>
                              </View>
                            ))}
                          </View>
                        </View>
                      ) : null}

                      <View style={styles.templateSection}>
                        <Text
                          style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}
                        >
                          {t('analysis.interpretationLabel')}
                        </Text>
                        <Text
                          style={[
                            TypographyTokens.subheadline,
                            { color: theme.colors.secondaryText },
                          ]}
                        >
                          {analysis.interpretation}
                        </Text>
                      </View>

                      {analysis.reflectionQuestions.length ? (
                        <View style={styles.templateSection}>
                          <Text
                            style={[
                              TypographyTokens.headline,
                              { color: theme.colors.primaryText },
                            ]}
                          >
                            {t('analysis.template.promptsTitle')}
                          </Text>
                          <View style={styles.promptsList}>
                            {analysis.reflectionQuestions.map((question, index) => (
                              <View key={`${index}-${question}`} style={styles.promptItem}>
                                <Ionicons
                                  name="help-circle-outline"
                                  size={16}
                                  color={theme.colors.primaryAccent}
                                />
                                <Text
                                  style={[
                                    TypographyTokens.subheadline,
                                    styles.promptItemText,
                                    { color: theme.colors.secondaryText },
                                  ]}
                                >
                                  {question}
                                </Text>
                              </View>
                            ))}
                          </View>
                        </View>
                      ) : null}
                      <Text
                        style={[TypographyTokens.footnote, { color: theme.colors.mutedText }]}
                      >
                        {analysis.disclaimer}
                      </Text>
                    </>
                  ) : null}
                  {!analysis && !isLoadingAnalysis ? (
                    <Text
                      style={[
                        TypographyTokens.subheadline,
                        { color: theme.colors.secondaryText },
                      ]}
                    >
                      {t('analysis.aiPrompt')}
                    </Text>
                  ) : null}
                  <Pressable
                    accessibilityRole="button"
                    disabled={isAnalyzing || isLoadingAnalysis}
                    onPress={() => void handleAnalyze()}
                    style={({ pressed }) => [
                      styles.orbPreviewChip,
                      {
                        borderColor: theme.colors.subtleBorder,
                        backgroundColor: theme.colors.elevatedSurface,
                        opacity:
                          isAnalyzing || isLoadingAnalysis ? 0.6 : pressed ? 0.72 : 1,
                      },
                    ]}
                  >
                    {isAnalyzing ? (
                      <ActivityIndicator
                        size="small"
                        color={theme.colors.primaryAccent}
                      />
                    ) : (
                      <Ionicons
                        name="sparkles-outline"
                        size={14}
                        color={theme.colors.primaryAccent}
                      />
                    )}
                    <Text
                      style={[TypographyTokens.caption, { color: theme.colors.primaryAccent }]}
                    >
                      {t(
                        isAnalyzing
                          ? 'analysis.analyzing'
                          : analysis
                            ? 'analysis.regenerateButton'
                            : 'analysis.generateButton',
                      )}
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <>
              <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
                {t('analysis.placeholderMessage')}
              </Text>

              <View style={styles.templateSection}>
                <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
                  {t('analysis.template.summaryTitle')}
                </Text>
                <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
                  {t('analysis.template.summaryBody')}
                </Text>
              </View>

              <View style={styles.templateSection}>
                <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
                  {t('analysis.template.symbolsTitle')}
                </Text>
                <View style={styles.symbolInsightList}>
                  {TEMPLATE_SYMBOL_MEANINGS.map((sym) => (
                    <View
                      key={sym.key}
                      style={[
                        styles.symbolInsightCard,
                        {
                          backgroundColor: theme.colors.elevatedSurface,
                          borderColor: theme.colors.subtleBorder,
                        },
                      ]}
                    >
                      <Ionicons
                        name={sym.icon}
                        size={ComponentMetrics.iconSizeSmall}
                        color={theme.colors.primaryAccent}
                      />
                      <View style={styles.symbolInsightText}>
                        <Text
                          style={[TypographyTokens.caption, { color: theme.colors.primaryText }]}
                        >
                          {t(`analysis.symbol.${sym.key}`)}
                        </Text>
                        <Text
                          style={[TypographyTokens.footnote, { color: theme.colors.secondaryText }]}
                        >
                          {t(`analysis.template.symbolNotes.${sym.key}`)}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>

              <View style={styles.templateSection}>
                <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
                  {t('analysis.template.themesTitle')}
                </Text>
                <View style={styles.themeBarsList}>
                  {TEMPLATE_THEMES.map((item) => {
                    const barColor =
                      item.tone === 'success'
                        ? theme.colors.success
                        : item.tone === 'gold'
                          ? theme.colors.goldAccent
                          : theme.colors.primaryAccent;
                    return (
                      <View key={item.key} style={styles.themeBarItem}>
                        <View style={styles.themeBarHeader}>
                          <Text
                            style={[TypographyTokens.caption, { color: theme.colors.primaryText }]}
                          >
                            {t(`analysis.template.themes.${item.key}`)}
                          </Text>
                          <Text
                            style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}
                          >
                            {item.percent}%
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.themeTrack,
                            { backgroundColor: theme.colors.subtleBorder },
                          ]}
                        >
                          <View
                            style={[
                              styles.themeFill,
                              { width: `${item.percent}%`, backgroundColor: barColor },
                            ]}
                          />
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>

              <View style={styles.templateSection}>
                <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
                  {t('analysis.template.promptsTitle')}
                </Text>
                <View style={styles.promptsList}>
                  {TEMPLATE_PROMPTS.map((key) => (
                    <View key={key} style={styles.promptItem}>
                      <Ionicons
                        name="help-circle-outline"
                        size={16}
                        color={theme.colors.primaryAccent}
                      />
                      <Text
                        style={[
                          TypographyTokens.subheadline,
                          styles.promptItemText,
                          { color: theme.colors.secondaryText },
                        ]}
                      >
                        {t(`analysis.template.prompts.${key}`)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push({ pathname: '/orb-preview', params: { mode: 'analyzing' } })
                }
                style={({ pressed }) => [
                  styles.orbPreviewChip,
                  {
                    borderColor: theme.colors.subtleBorder,
                    backgroundColor: theme.colors.elevatedSurface,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <Ionicons
                  name="sparkles-outline"
                  size={14}
                  color={theme.colors.primaryAccent}
                />
                <Text
                  style={[TypographyTokens.caption, { color: theme.colors.primaryAccent }]}
                >
                  {t('orb.openAnalyzingPreview')}
                </Text>
              </Pressable>
                </>
              )}
            </View>

            <Text style={[TypographyTokens.footnote, { color: theme.colors.mutedText }]}>
              {AppConstants.legal.interpretationDisclaimer}
            </Text>
          </View>
        </GlassCard>

        <View style={styles.actionRow}>
          <View style={styles.iconGroup}>
            {dream ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    dream.isFavorite
                      ? t('history.removeFavorite')
                      : t('history.addFavorite')
                  }
                  onPress={() => void toggleFavorite(dream.id)}
                  style={[
                    styles.circleAction,
                    {
                      backgroundColor: theme.colors.elevatedSurface,
                      shadowColor: theme.colors.shadowColor,
                    },
                  ]}
                >
                  <Ionicons
                    name={dream.isFavorite ? 'bookmark' : 'bookmark-outline'}
                    size={ComponentMetrics.iconSizeMedium}
                    color={
                      dream.isFavorite
                        ? theme.colors.primaryAccent
                        : theme.colors.primaryText
                    }
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('analysis.deleteButton')}
                  onPress={handleDelete}
                  style={[
                    styles.circleAction,
                    {
                      backgroundColor: theme.colors.elevatedSurface,
                      shadowColor: theme.colors.shadowColor,
                    },
                  ]}
                >
                  <Ionicons
                    name="trash-outline"
                    size={ComponentMetrics.iconSizeMedium}
                    color={theme.colors.error}
                  />
                </Pressable>
              </>
            ) : null}
          </View>

          <View style={styles.primaryActionGroup}>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                dream
                  ? router.push({ pathname: '/entry', params: { dreamId: dream.id } })
                  : router.push('/entry')
              }
              style={[styles.editPill, { backgroundColor: theme.colors.darkPill }]}
            >
              <Text style={[TypographyTokens.bodyEmphasis, { color: theme.colors.onDarkPill }]}>
                {dream ? t('analysis.editButton') : t('home.goToDreamEntry')}
              </Text>
            </Pressable>
            {!dream ? (
              <VoiceRecordButton
                variant="circle"
                onFallbackWrite={() => router.push('/entry')}
              />
            ) : null}
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.floatingPromptWrap,
          { paddingBottom: Math.max(insets.bottom, SpacingTokens.md) },
        ]}
      >
        <View
          style={[
            styles.floatingPrompt,
            {
              backgroundColor: theme.colors.elevatedSurface,
              shadowColor: theme.colors.shadowColor,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/entry')}
            style={styles.promptTextArea}
          >
            <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
              {t('analysis.bottomPrompt')}
            </Text>
          </Pressable>
          <View style={styles.promptActions}>
            <VoiceRecordButton
              variant="prompt"
              onFallbackWrite={() => router.push('/entry')}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.goToDreamEntry')}
              onPress={() => router.push('/entry')}
            >
              <Image source={DreamAssets.appIcon} style={styles.promptOrb} />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: SpacingTokens.md,
  },
  content: {
    paddingHorizontal: SpacingTokens.md,
    paddingTop: SpacingTokens.md,
    gap: SpacingTokens.md,
  },
  titleBlock: {
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
  previewBadge: {
    paddingHorizontal: SpacingTokens.sm,
    paddingVertical: SpacingTokens.xxs,
    borderRadius: RadiusTokens.pill,
  },
  centered: {
    textAlign: 'center',
  },
  artSpacer: {
    height: 120,
  },
  details: {
    gap: SpacingTokens.md,
  },
  group: {
    gap: SpacingTokens.xs,
  },
  analysisLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SpacingTokens.xs,
  },
  symbolChip: {
    paddingHorizontal: SpacingTokens.sm,
    paddingVertical: SpacingTokens.xxs + 2,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconGroup: {
    flexDirection: 'row',
    gap: SpacingTokens.sm,
  },
  circleAction: {
    width: 48,
    height: 48,
    borderRadius: RadiusTokens.pill,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  primaryActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
  editPill: {
    paddingHorizontal: SpacingTokens.xl,
    height: 48,
    borderRadius: RadiusTokens.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingPromptWrap: {
    position: 'absolute',
    left: SpacingTokens.md,
    right: SpacingTokens.md,
    bottom: 0,
  },
  floatingPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 58,
    borderRadius: RadiusTokens.pill,
    paddingLeft: SpacingTokens.lg,
    paddingRight: SpacingTokens.xs,
    gap: SpacingTokens.xs,
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  promptTextArea: {
    flex: 1,
    justifyContent: 'center',
    height: '100%',
  },
  promptActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
  promptOrb: {
    width: 46,
    height: 46,
    borderRadius: RadiusTokens.pill,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SpacingTokens.xs,
  },
  templatePill: {
    paddingHorizontal: SpacingTokens.xs,
    paddingVertical: 2,
    borderRadius: RadiusTokens.pill,
  },
  templateSection: {
    gap: SpacingTokens.xs,
    marginTop: SpacingTokens.sm,
  },
  symbolInsightList: {
    gap: SpacingTokens.xs,
  },
  symbolInsightCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SpacingTokens.xs,
    padding: SpacingTokens.sm,
    borderRadius: RadiusTokens.md,
    borderWidth: ComponentMetrics.borderWidth,
  },
  symbolInsightText: {
    flex: 1,
    gap: 2,
  },
  themeBarsList: {
    gap: SpacingTokens.xs,
  },
  themeBarItem: {
    gap: 4,
  },
  themeBarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  themeTrack: {
    height: 8,
    borderRadius: RadiusTokens.pill,
    overflow: 'hidden',
  },
  themeFill: {
    height: '100%',
    borderRadius: RadiusTokens.pill,
  },
  promptsList: {
    gap: SpacingTokens.xs,
  },
  promptItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SpacingTokens.xs,
  },
  promptItemText: {
    flex: 1,
  },
  orbPreviewChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: SpacingTokens.xs,
    paddingHorizontal: SpacingTokens.sm,
    paddingVertical: SpacingTokens.xxs + 2,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
  },
});
