import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DreamAssets } from '@/core/designSystem/assets';
import {
  EmptyStateView,
  GlassCard,
  GlassSearchBar,
  GlassSegmentedTabs,
  ScreenBackground,
} from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { DREAM_SYMBOLS } from '@/data/content/dreamSymbols';
import { SLEEP_SCIENCE_ARTICLES } from '@/data/content/sleepScienceArticles';
import type { ExploreCategoryFilter } from '@/domain/models/contentModels';
import { ExploreCollectionsPrototype } from '@/features/prototypes/ExploreCollectionsPrototype';
import {
  buildExploreCatalog,
  filterExploreCatalog,
} from './contentSearch';
import { ExploreEmblem } from './exploreVisuals';

export interface DreamDictionaryScreenProps {
  /** True when rendered directly inside the Explore tab instead of a pushed Stack screen. */
  showTabHeader?: boolean;
  /** Extension point for upcoming discovery sections without duplicating catalog UI. */
  footerSlot?: React.ReactNode;
}

export function DreamDictionaryScreen({
  showTabHeader = false,
  footerSlot,
}: DreamDictionaryScreenProps): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ExploreCategoryFilter>('all');

  const categories: { key: ExploreCategoryFilter; label: string }[] = useMemo(
    () => [
      { key: 'all', label: t('explore.filterAll') },
      { key: 'science', label: t('explore.filterScience') },
      { key: 'symbol', label: t('explore.filterSymbol') },
    ],
    [t],
  );

  const catalog = useMemo(
    () => buildExploreCatalog(SLEEP_SCIENCE_ARTICLES, DREAM_SYMBOLS),
    [],
  );

  const filteredItems = useMemo(
    () => filterExploreCatalog(catalog, query, category),
    [catalog, query, category],
  );

  const searchBar = (
    <GlassSearchBar
      value={query}
      onChangeText={setQuery}
      placeholder={t('explore.searchPlaceholder')}
      clearLabel={t('explore.clearSearch')}
    />
  );

  const catalogBody = (
    <View style={styles.bodySection}>
      {searchBar}

      <Pressable
        onPress={() => router.push('/explore/interpretations/search')}
        accessibilityRole="button"
        style={({ pressed }) => ({ opacity: pressed ? 0.84 : 1 })}
      >
        <GlassCard padding={SpacingTokens.md}>
          <View style={styles.interpretationsFeature}>
            <View
              style={[
                styles.interpretationsIcon,
                { backgroundColor: theme.colors.primaryAccent + '20' },
              ]}
            >
              <Ionicons
                name="book-outline"
                size={ComponentMetrics.iconSizeMedium}
                color={theme.colors.primaryAccent}
              />
            </View>
            <View style={styles.interpretationsText}>
              <Text
                style={[
                  TypographyTokens.headline,
                  { color: theme.colors.primaryText },
                ]}
              >
                {t('explore.interpretationsTitle')}
              </Text>
              <Text
                style={[
                  TypographyTokens.footnote,
                  { color: theme.colors.secondaryText },
                ]}
              >
                {t('explore.interpretationsSummary')}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={ComponentMetrics.iconSizeSmall}
              color={theme.colors.mutedText}
            />
          </View>
        </GlassCard>
      </Pressable>

      <GlassSegmentedTabs
        items={categories}
        value={category}
        onChange={setCategory}
        distribution="proportional"
      />

      <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
        {t('explore.showingCount', { count: filteredItems.length })}
      </Text>

      {filteredItems.length === 0 ? (
        <GlassCard>
          <EmptyStateView
            icon="search-outline"
            title={t('explore.emptyTitle')}
            message={t('explore.emptyMessage')}
            actionTitle={t('explore.clearFilters')}
            onActionPress={() => {
              setQuery('');
              setCategory('all');
            }}
          />
        </GlassCard>
      ) : (
        <View style={styles.list}>
          {filteredItems.map((item) => {
            const isScience = item.kind === 'science';
            return (
              <Pressable
                key={item.id}
                onPress={() =>
                  router.push(
                    isScience
                      ? { pathname: '/explore/science/[slug]', params: { slug: item.slug } }
                      : { pathname: '/explore/symbol/[slug]', params: { slug: item.slug } },
                  )
                }
                style={({ pressed }) => ({ opacity: pressed ? 0.82 : 1 })}
              >
                <GlassCard padding={SpacingTokens.sm + 2}>
                  <View style={styles.cardRow}>
                    <ExploreEmblem slug={item.slug} kind={item.kind} size={52} />

                    <View style={styles.cardBody}>
                      <View style={styles.cardMetaRow}>
                        <Text
                          style={[
                            TypographyTokens.badge,
                            {
                              color: isScience
                                ? theme.colors.primaryAccent
                                : theme.isDark
                                  ? theme.colors.peachAccent
                                  : '#B86E5C',
                            },
                          ]}
                        >
                          {isScience ? t('explore.kindScience') : t('explore.kindSymbol')}
                        </Text>
                        <Text
                          style={[TypographyTokens.badge, { color: theme.colors.mutedText }]}
                        >
                          •
                        </Text>
                        <Text
                          style={[TypographyTokens.badge, { color: theme.colors.mutedText }]}
                        >
                          {item.lastReviewedAt}
                        </Text>
                      </View>

                      <Text
                        style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={[
                          TypographyTokens.footnote,
                          { color: theme.colors.secondaryText },
                        ]}
                      >
                        {item.summary}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={ComponentMetrics.iconSizeSmall}
                      color={theme.colors.mutedText}
                    />
                  </View>
                </GlassCard>
              </Pressable>
            );
          })}
        </View>
      )}

      <ExploreCollectionsPrototype />

      {footerSlot ?? null}
    </View>
  );

  if (showTabHeader) {
    const heroHeight = 340 + insets.top;

    return (
      <ScreenBackground>
        <ScrollView
          contentInsetAdjustmentBehavior="never"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: Platform.OS === 'ios' ? insets.bottom + 88 : SpacingTokens.xl,
          }}
        >
          <View style={[styles.heroStage, { minHeight: heroHeight }]}>
            <Image
              source={DreamAssets.floatingDoor}
              resizeMode="cover"
              style={styles.heroImage}
            />

            {/* Subtle top sky gradient only behind title so the glowing arch stays 100% vivid */}
            <LinearGradient
              pointerEvents="none"
              colors={
                theme.isDark
                  ? ['rgba(23, 22, 37, 0.74)', 'rgba(23, 22, 37, 0.34)', 'rgba(23, 22, 37, 0)']
                  : ['rgba(246, 244, 252, 0.62)', 'rgba(246, 244, 252, 0.24)', 'rgba(246, 244, 252, 0)']
              }
              locations={[0, 0.58, 1]}
              style={[styles.heroTopFade, { height: insets.top + 112 }]}
            />

            {/* Luminous bottom blend straight into primaryBackground (no dark wash over the door) */}
            <LinearGradient
              pointerEvents="none"
              colors={
                theme.isDark
                  ? [
                      'rgba(23, 22, 37, 0)',
                      'rgba(23, 22, 37, 0.3)',
                      'rgba(23, 22, 37, 0.86)',
                      theme.colors.primaryBackground,
                    ]
                  : [
                      'rgba(246, 244, 252, 0)',
                      'rgba(246, 244, 252, 0.26)',
                      'rgba(246, 244, 252, 0.82)',
                      theme.colors.primaryBackground,
                    ]
              }
              locations={[0.58, 0.74, 0.9, 1]}
              style={StyleSheet.absoluteFill}
            />

            <View
              style={[
                styles.heroHeader,
                { paddingTop: insets.top + SpacingTokens.sm },
              ]}
            >
              <Text
                style={[
                  TypographyTokens.title1,
                  { color: theme.colors.primaryText },
                ]}
              >
                {t('explore.title')}
              </Text>
              <Text
                style={[
                  TypographyTokens.subheadline,
                  { color: theme.isDark ? '#E2DCF5' : theme.colors.secondaryText },
                ]}
              >
                {t('explore.heroSubtitle')}
              </Text>
            </View>
          </View>

          <View style={styles.heroOverlap}>{catalogBody}</View>
        </ScrollView>
      </ScreenBackground>
    );
  }

  return (
    <ScreenBackground>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.stackContent,
          { paddingBottom: insets.bottom + SpacingTokens.xl },
        ]}
      >
        <View style={styles.bannerWrap}>
          <Image
            source={DreamAssets.floatingDoor}
            style={styles.banner}
            resizeMode="cover"
          />
          <LinearGradient
            pointerEvents="none"
            colors={[
              'rgba(0, 0, 0, 0)',
              theme.isDark ? 'rgba(23, 22, 37, 0.35)' : 'rgba(246, 244, 252, 0.22)',
            ]}
            locations={[0.65, 1]}
            style={StyleSheet.absoluteFill}
          />
        </View>

        {catalogBody}
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  heroStage: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  heroTopFade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  heroHeader: {
    paddingHorizontal: SpacingTokens.md,
    gap: 2,
  },
  heroOverlap: {
    marginTop: -SpacingTokens.lg,
  },
  stackContent: {
    paddingTop: SpacingTokens.sm,
    gap: SpacingTokens.md,
  },
  bannerWrap: {
    marginHorizontal: SpacingTokens.md,
    borderRadius: RadiusTokens.xl,
    overflow: 'hidden',
  },
  banner: {
    width: '100%',
    height: 170,
  },
  bodySection: {
    paddingHorizontal: SpacingTokens.md,
    gap: SpacingTokens.md,
  },
  list: {
    gap: SpacingTokens.sm,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  cardBody: {
    flex: 1,
    gap: 3,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  interpretationsFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  interpretationsIcon: {
    width: 44,
    height: 44,
    borderRadius: RadiusTokens.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  interpretationsText: {
    flex: 1,
    gap: 3,
  },
});
