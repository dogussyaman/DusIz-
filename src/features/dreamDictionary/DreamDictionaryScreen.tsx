import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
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
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DreamAssets } from '@/core/designSystem/assets';
import {
  EmptyStateView,
  GlassCard,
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

const CATEGORIES: { key: ExploreCategoryFilter; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: 'science', label: 'Uyku Bilimi' },
  { key: 'symbol', label: 'Rüya Sembolleri' },
];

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

  const catalog = useMemo(
    () => buildExploreCatalog(SLEEP_SCIENCE_ARTICLES, DREAM_SYMBOLS),
    [],
  );

  const filteredItems = useMemo(
    () => filterExploreCatalog(catalog, query, category),
    [catalog, query, category],
  );

  const searchBar = (
    <View
      style={[
        styles.searchBox,
        {
          borderColor: theme.colors.glassBorder,
          shadowColor: theme.colors.shadowColor,
        },
      ]}
    >
      <BlurView
        intensity={theme.isDark ? 34 : 42}
        tint={theme.isDark ? 'dark' : 'light'}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: theme.isDark
              ? 'rgba(32, 30, 50, 0.56)'
              : 'rgba(255, 255, 255, 0.62)',
          },
        ]}
      />
      <Ionicons
        name="search-outline"
        size={ComponentMetrics.iconSizeSmall}
        color={theme.colors.secondaryText}
      />
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Konu veya sembol ara (ör. REM, su, yılan)..."
        placeholderTextColor={theme.colors.mutedText}
        returnKeyType="search"
        autoCapitalize="none"
        style={[
          TypographyTokens.subheadline,
          styles.searchInput,
          { color: theme.colors.primaryText },
        ]}
      />
      {query.length > 0 ? (
        <Pressable
          onPress={() => setQuery('')}
          accessibilityRole="button"
          accessibilityLabel="Aramayı temizle"
          hitSlop={8}
        >
          <Ionicons
            name="close-circle"
            size={ComponentMetrics.iconSizeSmall}
            color={theme.colors.mutedText}
          />
        </Pressable>
      ) : null}
    </View>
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
        items={CATEGORIES}
        value={category}
        onChange={setCategory}
        distribution="proportional"
      />

      <Text style={[TypographyTokens.caption, { color: theme.colors.mutedText }]}>
        {filteredItems.length} içerik gösteriliyor
      </Text>

      {filteredItems.length === 0 ? (
        <GlassCard>
          <EmptyStateView
            icon="search-outline"
            title="Sonuç bulunamadı"
            message="Farklı bir anahtar kelime veya kategori deneyebilirsin."
            actionTitle="Filtreleri Temizle"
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
                          {isScience ? 'Uyku Bilimi' : 'Rüya Sembolü'}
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
                        numberOfLines={1}
                        style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}
                      >
                        {item.title}
                      </Text>
                      <Text
                        numberOfLines={2}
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
                Keşfet
              </Text>
              <Text
                style={[
                  TypographyTokens.subheadline,
                  { color: theme.isDark ? '#E2DCF5' : theme.colors.secondaryText },
                ]}
              >
                Uyku bilimi rehberi ve Türkçe rüya sembolleri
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
    minHeight: ComponentMetrics.textFieldMinHeight,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
    paddingHorizontal: SpacingTokens.md,
    overflow: 'hidden',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    paddingVertical: SpacingTokens.xs,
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
