import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DreamAssets } from '@/core/designSystem/assets';
import {
  EmptyStateView,
  ErrorStateView,
  GlassCard,
  GlassSegmentedTabs,
  IconButton,
  LoadingView,
  SectionHeader,
} from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { formatMediumDate } from '@/core/utilities/dateFormatting';
import { useDreams } from '@/features/dreams/DreamsContext';
import { VoiceRecordButton } from '@/features/dreamEntry/VoiceRecordButton';
import {
  calculateMoodBalance,
  filterDreamsByRange,
  type DreamStatsRange,
} from './dreamStats';

export function DreamHistoryScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { dreams, isLoading, errorMessage, refreshDreams, toggleFavorite } = useDreams();
  const [selectedRange, setSelectedRange] = useState<DreamStatsRange>('week');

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

  const barRatios = [
    balance.negativePercent / 100,
    (balance.negativePercent + balance.neutralPercent) / 200,
    balance.neutralPercent / 100,
    Math.max(balance.positivePercent, balance.neutralPercent, balance.negativePercent) / 100,
    (balance.positivePercent + balance.neutralPercent) / 200,
    balance.positivePercent / 100,
  ];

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
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Platform.OS === 'ios' ? SpacingTokens.sm : insets.top + SpacingTokens.sm,
            paddingBottom: SpacingTokens.xl,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={[TypographyTokens.title1, { color: theme.colors.primaryText }]}>
              {t('tab.dreams')}
            </Text>
            <Text
              style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}
            >
              {t('history.dreamCount', { count: filteredDreams.length })}
            </Text>
          </View>
          <IconButton
            icon="heart-outline"
            accessibilityLabel={t('favorites.title')}
            onPress={() => router.push('/favorites')}
          />
        </View>

        <GlassSegmentedTabs
          items={ranges}
          value={selectedRange}
          onChange={setSelectedRange}
        />

        {isLoading ? (
          <LoadingView />
        ) : errorMessage ? (
          <GlassCard>
            <ErrorStateView
              title={t('history.loadErrorTitle')}
              message={errorMessage}
              onRetry={() => void refreshDreams()}
            />
          </GlassCard>
        ) : filteredDreams.length === 0 ? (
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

                <View style={styles.barsRow}>
                  {barRatios.map((ratio, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.barPill,
                        {
                          height: 20 + Math.max(0.08, ratio) * 52,
                          backgroundColor: theme.colors.elevatedSurface,
                        },
                      ]}
                    />
                  ))}
                </View>

                <View style={styles.metricsFooter}>
                  <View>
                    <Text
                      style={[TypographyTokens.title3, { color: theme.colors.primaryAccent }]}
                    >
                      {balance.positivePercent}%
                    </Text>
                    <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
                      {t('history.positive')}
                    </Text>
                  </View>
                  <View style={styles.metricCenter}>
                    <Text style={[TypographyTokens.title3, { color: theme.colors.goldAccent }]}>
                      {balance.neutralPercent}%
                    </Text>
                    <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
                      {t('history.neutral')}
                    </Text>
                  </View>
                  <View style={styles.metricRight}>
                    <Text
                      style={[TypographyTokens.title3, { color: theme.colors.coralAccent }]}
                    >
                      {balance.negativePercent}%
                    </Text>
                    <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
                      {t('history.negative')}
                    </Text>
                  </View>
                </View>
              </View>
            </GlassCard>

            <SectionHeader
              title={t('history.listTitle')}
              actionTitle={t('home.goToDreamEntry')}
              onActionPress={() => router.push('/entry')}
              actionAccessory={
                <VoiceRecordButton
                  variant="inline"
                  onFallbackWrite={() => router.push('/entry')}
                />
              }
            />

            <View style={styles.list}>
              {filteredDreams.map((dream) => (
                <Pressable
                  key={dream.id}
                  onPress={() =>
                    router.push({
                      pathname: '/analysis/[dreamId]',
                      params: { dreamId: dream.id },
                    })
                  }
                >
                  <GlassCard padding={SpacingTokens.md}>
                    <View style={styles.dreamCardRow}>
                      <View style={styles.dreamMeta}>
                        <Text
                          numberOfLines={1}
                          style={[
                            TypographyTokens.headline,
                            { color: theme.colors.primaryText },
                          ]}
                        >
                          {dream.title}
                        </Text>
                        <Text
                          numberOfLines={2}
                          style={[
                            TypographyTokens.subheadline,
                            { color: theme.colors.secondaryText },
                          ]}
                        >
                          {dream.content}
                        </Text>
                        <View style={styles.metaFooter}>
                          <Text
                            style={[
                              TypographyTokens.caption,
                              { color: theme.colors.mutedText },
                            ]}
                          >
                            {formatMediumDate(new Date(dream.createdAt))}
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
                  </GlassCard>
                </Pressable>
              ))}
            </View>
          </>
        )}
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
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: SpacingTokens.md,
    height: 76,
  },
  barPill: {
    width: 14,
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
  list: {
    gap: SpacingTokens.sm,
  },
  dreamCardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SpacingTokens.sm,
  },
  dreamMeta: {
    flex: 1,
    gap: SpacingTokens.xxs + 2,
  },
  metaFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
    marginTop: SpacingTokens.xxs,
  },
  moodBadge: {
    paddingHorizontal: SpacingTokens.xs,
    paddingVertical: 2,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
  },
  favoriteButton: {
    padding: SpacingTokens.xxs,
  },
});
