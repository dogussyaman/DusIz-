import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DreamAssets } from '@/core/designSystem/assets';
import {
  EmptyStateView,
  ErrorStateView,
  GlassCard,
  GlassSearchBar,
  GlassSegmentedTabs,
  IconButton,
  LoadingView,
  PrimaryButton,
} from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { formatMediumDate } from '@/core/utilities/dateFormatting';
import type { Dream } from '@/domain/models';
import { useDreams } from '@/features/dreams/DreamsContext';
import { VoiceRecordButton } from '@/features/dreamEntry/VoiceRecordButton';
import { HistoryPrototypeInsights } from '@/features/prototypes/HistoryPrototypeInsights';
import {
  calculateMoodBalance,
  classifyMoodPolarity,
  filterDreamsByRange,
  groupDreamsByDay,
  type DreamStatsRange,
} from './dreamStats';

export function DreamHistoryScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { dreams, isLoading, errorMessage, refreshDreams, toggleFavorite } = useDreams();
  const [selectedRange, setSelectedRange] = useState<DreamStatsRange>('week');
  const [searchText, setSearchText] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const isDemoPreview = dreams.some((dream) => dream.id.startsWith('demo-'));
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshDreams();
    } finally {
      setIsRefreshing(false);
    }
  };

  const ranges: { key: DreamStatsRange; label: string }[] = [
    { key: 'week', label: t('history.rangeWeek') },
    { key: 'month', label: t('history.rangeMonth') },
    { key: 'allTime', label: t('history.rangeAll') },
  ];

  const filteredDreams = useMemo(
    () => filterDreamsByRange(dreams, selectedRange),
    [dreams, selectedRange],
  );
  const balance = useMemo(
    () => calculateMoodBalance(filteredDreams),
    [filteredDreams],
  );
  const visibleDreams = useMemo(() => {
    const query = searchText.trim().toLocaleLowerCase(i18n.language);
    return filteredDreams.filter((dream) => {
        if (!query) return true;
        const moodLabel = dream.mood ? t(`mood.${dream.mood}`) : '';
        return [dream.title, dream.content, moodLabel].some((value) =>
          value.toLocaleLowerCase(i18n.language).includes(query),
        );
      });
  }, [filteredDreams, i18n.language, searchText, t]);
  const dateGroups = useMemo(() => groupDreamsByDay(visibleDreams), [visibleDreams]);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.primaryBackground }]}>
      <Image
        source={DreamAssets.auraBg}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={
          theme.isDark
            ? [
                theme.colors.primaryBackground,
                theme.colors.heroGradientMid,
                theme.colors.heroGradientBottom,
              ]
            : [theme.colors.primaryBackground, theme.colors.heroGradientTop]
        }
        locations={theme.isDark ? [0, 0.45, 1] : [0, 0.28]}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={theme.colors.primaryAccent}
            colors={[theme.colors.primaryAccent]}
            progressBackgroundColor={theme.colors.elevatedSurface}
          />
        }
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Platform.OS === 'ios' ? SpacingTokens.sm : insets.top + SpacingTokens.sm,
            paddingBottom: Platform.OS === 'ios' ? insets.bottom + 88 : SpacingTokens.xl,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View>
            <View style={styles.eyebrow}>
              <Ionicons
                name="sparkles-outline"
                size={ComponentMetrics.iconSizeSmall}
                color={theme.colors.primaryAccent}
              />
              <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
                {t('history.journalSubtitle')}
              </Text>
            </View>
            <Text style={[TypographyTokens.title1, { color: theme.colors.primaryText }]}>
              {t('tab.dreams')}
            </Text>
            <Text
              style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}
            >
              {t('history.dreamCount', { count: dreams.length })}
            </Text>
          </View>
          <IconButton
            icon="heart-outline"
            accessibilityLabel={t('favorites.title')}
            onPress={() => router.push('/favorites')}
          />
        </View>

        {isDemoPreview ? (
          <View style={[styles.previewNotice, { backgroundColor: theme.colors.softLavenderSurface }]}>
            <Ionicons name="sparkles-outline" size={14} color={theme.colors.primaryAccent} />
            <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
              {t('history.previewTag')} · {t('history.previewNotice')}
            </Text>
          </View>
        ) : null}

        <PrimaryButton
          title={t('history.newDream')}
          icon="add-outline"
          onPress={() => router.push('/entry')}
        />

        <GlassSegmentedTabs
          items={ranges}
          value={selectedRange}
          onChange={setSelectedRange}
        />

        {dreams.length > 0 ? (
          <GlassSearchBar
            value={searchText}
            onChangeText={setSearchText}
            placeholder={t('history.searchPlaceholder')}
            clearLabel={t('common.clearSearch')}
          />
        ) : null}

        {isLoading && dreams.length === 0 ? (
          <LoadingView />
        ) : errorMessage ? (
          <GlassCard>
            <ErrorStateView
              title={t('history.loadErrorTitle')}
              message={errorMessage}
              onRetry={() => void refreshDreams()}
            />
          </GlassCard>
        ) : dreams.length === 0 ? (
          <GlassCard>
            <EmptyStateView
              icon="moon-outline"
              title={t('history.emptyTitle')}
              message={t('history.emptySubtitle')}
              actionTitle={t('history.writeFirstDream')}
              onActionPress={() => router.push('/entry')}
              trailingAction={
                <VoiceRecordButton onFallbackWrite={() => router.push('/entry')} />
              }
            />
          </GlassCard>
        ) : filteredDreams.length === 0 ? (
          <GlassCard>
            <EmptyStateView
              icon="calendar-outline"
              title={t('history.emptyRangeTitle')}
              message={t('history.emptyRangeSubtitle')}
              actionTitle={t('history.rangeAll')}
              onActionPress={() => setSelectedRange('allTime')}
            />
          </GlassCard>
        ) : visibleDreams.length === 0 ? (
          <GlassCard>
            <EmptyStateView
              icon="search-outline"
              title={t('history.emptySearchTitle')}
              message={t('history.emptySearchSubtitle')}
              actionTitle={t('common.clearSearch')}
              onActionPress={() => setSearchText('')}
            />
          </GlassCard>
        ) : (
          <>
            <GlassCard>
              <View style={styles.balanceCard}>
                <View style={styles.balanceHeader}>
                  <Text
                    style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}
                  >
                    {t('history.balanceTitle')}
                  </Text>
                  <Text
                    style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}
                  >
                    {t('history.dreamCount', { count: balance.total })}
                  </Text>
                </View>

                <View style={styles.moodTrack}>
                  {balance.positiveCount > 0 ? (
                    <View
                      style={[
                        styles.moodSegment,
                        { flex: balance.positiveCount, backgroundColor: theme.colors.success },
                      ]}
                    />
                  ) : null}
                  {balance.neutralCount > 0 ? (
                    <View
                      style={[
                        styles.moodSegment,
                        { flex: balance.neutralCount, backgroundColor: theme.colors.goldAccent },
                      ]}
                    />
                  ) : null}
                  {balance.negativeCount > 0 ? (
                    <View
                      style={[
                        styles.moodSegment,
                        { flex: balance.negativeCount, backgroundColor: theme.colors.error },
                      ]}
                    />
                  ) : null}
                </View>

                <View style={styles.metricsFooter}>
                  <View>
                    <Text
                      style={[TypographyTokens.title3, { color: theme.colors.success }]}
                    >
                      {balance.positiveCount}
                    </Text>
                    <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
                      {t('history.positive')} · {balance.positivePercent}%
                    </Text>
                  </View>
                  <View style={styles.metricCenter}>
                    <Text style={[TypographyTokens.title3, { color: theme.colors.goldAccent }]}>
                      {balance.neutralCount}
                    </Text>
                    <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
                      {t('history.neutral')} · {balance.neutralPercent}%
                    </Text>
                  </View>
                  <View style={styles.metricRight}>
                    <Text
                      style={[TypographyTokens.title3, { color: theme.colors.error }]}
                    >
                      {balance.negativeCount}
                    </Text>
                    <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
                      {t('history.negative')} · {balance.negativePercent}%
                    </Text>
                  </View>
                </View>
              </View>
            </GlassCard>

            <View style={styles.listHeader}>
              <View>
                <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
                  {t('history.listTitle')}
                </Text>
                <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
                  {t('history.dreamCount', { count: visibleDreams.length })}
                </Text>
              </View>
              <VoiceRecordButton
                variant="inline"
                onFallbackWrite={() => router.push('/entry')}
              />
            </View>

            <View style={styles.timeline}>
              {dateGroups.map((group) => (
                <View key={group.key} style={styles.timelineGroup}>
                  <View style={styles.timelineHeading}>
                    <View
                      style={[
                        styles.timelineDot,
                        { backgroundColor: theme.colors.primaryAccent },
                      ]}
                    />
                    <Text
                      style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}
                    >
                      {group.date ? formatMediumDate(group.date) : t('history.dateUnknown')}
                    </Text>
                    <View
                      style={[
                        styles.timelineRule,
                        { backgroundColor: theme.colors.subtleBorder },
                      ]}
                    />
                    <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
                      {t('history.groupCount', { count: group.dreams.length })}
                    </Text>
                  </View>

                  <View style={styles.list}>
                    {group.dreams.map((dream: Dream) => {
                      const moodPolarity = classifyMoodPolarity(dream.mood);
                      const moodColor =
                        moodPolarity === 'positive'
                          ? theme.colors.success
                          : moodPolarity === 'negative'
                            ? theme.colors.error
                            : theme.colors.goldAccent;

                      return (
                        <Pressable
                          key={dream.id}
                          onPress={() =>
                            router.push({
                              pathname: '/analysis/[dreamId]',
                              params: { dreamId: dream.id },
                            })
                          }
                          accessibilityRole="button"
                          style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
                        >
                          <GlassCard padding={SpacingTokens.md}>
                            <View style={styles.dreamCardRow}>
                              <View
                                style={[styles.dreamAccent, { backgroundColor: moodColor }]}
                              />
                              <View style={styles.dreamMeta}>
                                <View style={styles.dreamTitleRow}>
                                  <Text
                                    numberOfLines={1}
                                    style={[
                                      TypographyTokens.headline,
                                      styles.dreamTitle,
                                      { color: theme.colors.primaryText },
                                    ]}
                                  >
                                    {dream.title}
                                  </Text>
                                  <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel={
                                      dream.isFavorite
                                        ? t('history.removeFavorite')
                                        : t('history.addFavorite')
                                    }
                                    onPress={() => void toggleFavorite(dream.id)}
                                    hitSlop={8}
                                    style={styles.favoriteButton}
                                  >
                                    <Ionicons
                                      name={dream.isFavorite ? 'bookmark' : 'bookmark-outline'}
                                      size={ComponentMetrics.iconSizeMedium}
                                      color={
                                        dream.isFavorite
                                          ? theme.colors.primaryAccent
                                          : theme.colors.mutedText
                                      }
                                    />
                                  </Pressable>
                                </View>
                                <Text
                                  numberOfLines={2}
                                  style={[
                                    TypographyTokens.subheadline,
                                    { color: theme.colors.secondaryText },
                                  ]}
                                >
                                  {dream.content}
                                </Text>
                                {dream.mood ? (
                                  <View
                                    style={[
                                      styles.moodBadge,
                                      {
                                        backgroundColor: theme.colors.elevatedSurface,
                                        borderColor: theme.colors.subtleBorder,
                                      },
                                    ]}
                                  >
                                    <View
                                      style={[styles.moodBadgeDot, { backgroundColor: moodColor }]}
                                    />
                                    <Text
                                      style={[
                                        TypographyTokens.badge,
                                        { color: theme.colors.primaryText },
                                      ]}
                                    >
                                      {t(`mood.${dream.mood}`)}
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                            </View>
                          </GlassCard>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        <HistoryPrototypeInsights />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: SpacingTokens.md,
    gap: SpacingTokens.lg,
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
    marginBottom: SpacingTokens.xxs,
  },
  previewNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
    paddingHorizontal: SpacingTokens.sm,
    paddingVertical: SpacingTokens.xs,
    borderRadius: RadiusTokens.pill,
    alignSelf: 'flex-start',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceCard: {
    gap: SpacingTokens.md,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SpacingTokens.sm,
  },
  moodTrack: {
    height: 10,
    flexDirection: 'row',
    gap: 2,
    overflow: 'hidden',
    borderRadius: RadiusTokens.pill,
  },
  moodSegment: {
    borderRadius: RadiusTokens.pill,
  },
  metricsFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricCenter: {
    alignItems: 'center',
  },
  metricRight: {
    alignItems: 'flex-end',
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeline: {
    gap: SpacingTokens.lg,
  },
  timelineGroup: {
    gap: SpacingTokens.sm,
  },
  timelineHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: RadiusTokens.pill,
  },
  timelineRule: {
    flex: 1,
    height: ComponentMetrics.borderWidth,
  },
  list: {
    gap: SpacingTokens.sm,
  },
  dreamCardRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: SpacingTokens.sm,
  },
  dreamAccent: {
    width: 3,
    borderRadius: RadiusTokens.pill,
  },
  dreamMeta: {
    flex: 1,
    gap: SpacingTokens.xxs + 2,
  },
  dreamTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SpacingTokens.xs,
  },
  dreamTitle: {
    flex: 1,
  },
  moodBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xxs,
    paddingHorizontal: SpacingTokens.xs,
    paddingVertical: SpacingTokens.xxs,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
  },
  moodBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: RadiusTokens.pill,
  },
  favoriteButton: {
    padding: SpacingTokens.xxs,
  },
});
