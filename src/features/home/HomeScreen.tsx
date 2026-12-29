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
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppConstants } from '@/core/constants/appConstants';
import { DreamAssets } from '@/core/designSystem/assets';
import {
  GlassCard,
  IconButton,
  PrimaryButton,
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
import { DREAM_SYMBOLS } from '@/data/content/dreamSymbols';
import { SLEEP_SCIENCE_ARTICLES } from '@/data/content/sleepScienceArticles';
import { useDependencies } from '@/di/DependencyProvider';
import { VoiceRecordButton } from '@/features/dreamEntry/VoiceRecordButton';
import { useDreams } from '@/features/dreams/DreamsContext';
import { classifyMoodPolarity } from '@/features/dreamHistory/dreamStats';
import { HomePrototypeSections } from '@/features/prototypes/HomePrototypeSections';
import { SpinningHeroGlobe, type GlobeSpinDirection } from './SpinningHeroGlobe';

// Measured exact circle bounds of the orb inside dream-orb-hero.jpg (864x1152, dead-center 509px).
const ORB_SRC_WIDTH = 864;
const ORB_SRC_HEIGHT = 1152;
const ORB_SRC_DIAMETER = 509;

type SpinTestMode = 'off' | GlobeSpinDirection;

export function HomeScreen(): React.JSX.Element {
  const theme = useAppTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { environment, isMockMode } = useDependencies();
  const { dreams, refreshDreams } = useDreams();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [spinMode, setSpinMode] = useState<SpinTestMode>('off');
  const isSpinActive = spinMode !== 'off';

  const latestDream = useMemo(() => {
    if (dreams.length === 0) return null;
    return [...dreams].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
  }, [dreams]);
  const favoriteCount = useMemo(
    () => dreams.filter((dream) => dream.isFavorite).length,
    [dreams],
  );
  const exploreTotalCount = SLEEP_SCIENCE_ARTICLES.length + DREAM_SYMBOLS.length;
  const latestMoodPolarity = latestDream ? classifyMoodPolarity(latestDream.mood) : null;
  const latestMoodColor =
    latestMoodPolarity === 'positive'
      ? theme.colors.success
      : latestMoodPolarity === 'negative'
        ? theme.colors.error
        : theme.colors.goldAccent;

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshDreams();
    } finally {
      setIsRefreshing(false);
    }
  };

  const cycleSpinMode = () => {
    setSpinMode((prev) => (prev === 'off' ? 'right' : prev === 'right' ? 'left' : 'off'));
  };

  // Compute exact cover-scaled globe coordinates matching heroBackdropImage
  const heroStageHeight = 500 + insets.top;
  const heroBackdropWidth = width + 36;
  const coverScale = Math.max(
    heroBackdropWidth / ORB_SRC_WIDTH,
    heroStageHeight / ORB_SRC_HEIGHT,
  );
  const orbDiameter = ORB_SRC_DIAMETER * coverScale;
  const orbLeft = width / 2 - orbDiameter / 2;
  const orbTop = -12 + heroStageHeight / 2 - orbDiameter / 2;

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.primaryBackground }]}>
      <ScrollView
        contentInsetAdjustmentBehavior="never"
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
          styles.scrollContent,
          { paddingBottom: Platform.OS === 'ios' ? insets.bottom + 88 : SpacingTokens.xl },
        ]}
      >
        <View style={[styles.heroStage, { height: heroStageHeight }]}>
          <Image
            source={DreamAssets.orbHero}
            resizeMode="cover"
            style={[styles.heroBackdropImage, { height: heroStageHeight }]}
          />

          {/* True 3D horizontal Y-axis rotating glass globe test layer */}
          {isSpinActive ? (
            <SpinningHeroGlobe
              diameter={orbDiameter}
              direction={spinMode}
              left={orbLeft}
              top={orbTop}
            />
          ) : null}
          <LinearGradient
            colors={[
              theme.colors.heroVeilStart,
              theme.colors.heroVeilMid,
              theme.colors.heroGradientTop,
            ]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0.15, y: 0.78 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={
              theme.isDark
                ? [
                    theme.colors.heroGradientTop,
                    theme.colors.heroScrimColor,
                    theme.colors.heroGradientMid,
                    theme.colors.primaryBackground,
                  ]
                : [
                    theme.colors.heroGradientTop,
                    theme.colors.heroGradientTop,
                    theme.colors.heroGradientMid,
                    theme.colors.primaryBackground,
                  ]
            }
            locations={[0, 0.44, 0.78, 1]}
            style={StyleSheet.absoluteFill}
          />

          <View
            style={[
              styles.heroOverlay,
              {
                paddingTop: insets.top + SpacingTokens.sm,
              },
            ]}
          >
            <View style={styles.topBar}>
              <View style={styles.brandRow}>
                <Image source={DreamAssets.appIcon} style={styles.brandIcon} />
                <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
                  {environment.brandDisplayName}
                </Text>
              </View>
              <View style={styles.topBarActions}>
                {__DEV__ ? (
                  <Pressable
                    onPress={cycleSpinMode}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSpinActive }}
                    style={({ pressed }) => [
                      styles.testButton,
                      {
                        backgroundColor: isSpinActive
                          ? theme.colors.darkPill
                          : theme.colors.glassOverlay,
                        borderColor: isSpinActive
                          ? theme.colors.primaryAccent
                          : theme.colors.subtleBorder,
                        opacity: pressed ? 0.72 : 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name={
                        spinMode === 'right'
                          ? 'arrow-forward-circle-outline'
                          : spinMode === 'left'
                            ? 'arrow-back-circle-outline'
                            : 'globe-outline'
                      }
                      size={15}
                      color={
                        isSpinActive
                          ? theme.colors.onDarkPill
                          : theme.colors.primaryAccent
                      }
                    />
                    <Text
                      style={[
                        TypographyTokens.caption,
                        {
                          color: isSpinActive
                            ? theme.colors.onDarkPill
                            : theme.colors.primaryText,
                        },
                      ]}
                    >
                      {spinMode === 'right'
                        ? 'Test • Sağa'
                        : spinMode === 'left'
                          ? 'Test • Sola'
                          : 'Test'}
                    </Text>
                  </Pressable>
                ) : null}
                <IconButton
                  icon="settings-outline"
                  accessibilityLabel={t('settings.title')}
                  onPress={() => router.push('/settings')}
                />
              </View>
            </View>

            {isMockMode ? (
              <View
                style={[
                  styles.modePill,
                  {
                    backgroundColor: theme.colors.glassOverlay,
                    borderColor: theme.colors.subtleBorder,
                  },
                ]}
              >
                <Ionicons
                  name="sparkles-outline"
                  size={14}
                  color={theme.colors.primaryAccent}
                />
                <Text style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}>
                  {t('common.mockModeNotice')}
                </Text>
              </View>
            ) : null}

            <View style={styles.orbSpacer} />

            <View style={styles.heroCopy}>
              <Text
                style={[
                  TypographyTokens.display,
                  styles.centered,
                  { color: theme.colors.primaryText },
                ]}
              >
                {t('home.heroTitle')}
              </Text>
              <Text
                style={[
                  TypographyTokens.subheadline,
                  styles.centered,
                  { color: theme.colors.secondaryText },
                ]}
              >
                {t('home.subtitle')}
              </Text>
            </View>

            <View style={styles.writeActionRow}>
              <PrimaryButton
                title={t('home.goToDreamEntry')}
                icon="moon-outline"
                style={styles.writeButtonGrow}
                onPress={() => router.push('/entry')}
              />
              <VoiceRecordButton onFallbackWrite={() => router.push('/entry')} />
            </View>
          </View>
        </View>

        <View style={styles.lowerSection}>
          {latestDream ? (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/analysis/[dreamId]',
                  params: { dreamId: latestDream.id },
                })
              }
              accessibilityRole="button"
              style={({ pressed }) => ({ opacity: pressed ? 0.84 : 1 })}
            >
              <GlassCard padding={SpacingTokens.md}>
                <View style={styles.latestRow}>
                  <View
                    style={[
                      styles.latestMoodDot,
                      { backgroundColor: latestMoodColor },
                    ]}
                  />
                  <View style={styles.latestCopy}>
                    <Text
                      style={[
                        TypographyTokens.badge,
                        { color: theme.colors.primaryAccent },
                      ]}
                    >
                      {t('home.latestDreamLabel')} ·{' '}
                      {formatMediumDate(new Date(latestDream.createdAt))}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        TypographyTokens.headline,
                        { color: theme.colors.primaryText },
                      ]}
                    >
                      {latestDream.title}
                    </Text>
                    {latestDream.mood ? (
                      <Text
                        numberOfLines={1}
                        style={[
                          TypographyTokens.caption,
                          { color: theme.colors.secondaryText },
                        ]}
                      >
                        {t(`mood.${latestDream.mood}`)}
                      </Text>
                    ) : null}
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={ComponentMetrics.iconSizeSmall}
                    color={theme.colors.mutedText}
                  />
                </View>
              </GlassCard>
            </Pressable>
          ) : null}

          <SectionHeader title={t('home.quickAccess')} />

          <View style={styles.cardGrid}>
            <Pressable
              onPress={() => router.push('/explore/interpretations/search')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.gridHalf, { opacity: pressed ? 0.84 : 1 }]}
            >
              <GlassCard padding={0}>
                <View style={styles.featureCard}>
                  <View style={styles.thumbWrap}>
                    <Image
                      source={DreamAssets.skyWhale}
                      style={styles.featureThumb}
                      resizeMode="cover"
                    />
                    {theme.isDark ? (
                      <View
                        pointerEvents="none"
                        style={[
                          StyleSheet.absoluteFill,
                          { backgroundColor: theme.colors.heroScrimColor },
                        ]}
                      />
                    ) : null}
                  </View>
                  <View style={styles.featureText}>
                    <Text
                      numberOfLines={1}
                      style={[TypographyTokens.caption, { color: theme.colors.primaryText }]}
                    >
                      {t('interpretations.title')}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[TypographyTokens.badge, { color: theme.colors.mutedText }]}
                    >
                      {t('home.interpretationsSubtitle')}
                    </Text>
                  </View>
                </View>
              </GlassCard>
            </Pressable>

            <Pressable
              onPress={() => router.push('/explore')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.gridHalf, { opacity: pressed ? 0.84 : 1 }]}
            >
              <GlassCard padding={0}>
                <View style={styles.featureCard}>
                  <View style={styles.thumbWrap}>
                    <Image
                      source={DreamAssets.floatingDoor}
                      style={styles.featureThumb}
                      resizeMode="cover"
                    />
                    {theme.isDark ? (
                      <View
                        pointerEvents="none"
                        style={[
                          StyleSheet.absoluteFill,
                          { backgroundColor: theme.colors.heroScrimColor },
                        ]}
                      />
                    ) : null}
                  </View>
                  <View style={styles.featureText}>
                    <Text
                      numberOfLines={1}
                      style={[TypographyTokens.caption, { color: theme.colors.primaryText }]}
                    >
                      {t('tab.explore')}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[TypographyTokens.badge, { color: theme.colors.mutedText }]}
                    >
                      {t('home.exploreCount', { count: exploreTotalCount })}
                    </Text>
                  </View>
                </View>
              </GlassCard>
            </Pressable>
          </View>

          <Pressable
            onPress={() => router.push('/favorites')}
            accessibilityRole="button"
            style={({ pressed }) => ({ opacity: pressed ? 0.84 : 1 })}
          >
            <GlassCard padding={SpacingTokens.sm}>
              <View style={styles.wideRow}>
                <Image
                  source={DreamAssets.lighthouseSea}
                  style={styles.wideThumb}
                  resizeMode="cover"
                />
                <View style={styles.wideText}>
                  <Text
                    style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}
                  >
                    {t('favorites.title')}
                  </Text>
                  <Text
                    style={[TypographyTokens.caption, { color: theme.colors.secondaryText }]}
                  >
                    {t('home.favoritesSubtitle')}
                  </Text>
                </View>
                {favoriteCount > 0 ? (
                  <View
                    style={[
                      styles.countBadge,
                      { backgroundColor: theme.colors.softLavenderSurface },
                    ]}
                  >
                    <Text
                      style={[
                        TypographyTokens.badge,
                        { color: theme.colors.primaryAccent },
                      ]}
                    >
                      {favoriteCount}
                    </Text>
                  </View>
                ) : null}
                <Ionicons
                  name="chevron-forward"
                  size={ComponentMetrics.iconSizeSmall}
                  color={theme.colors.mutedText}
                />
              </View>
            </GlassCard>
          </Pressable>

          <HomePrototypeSections />

          <Text
            style={[
              TypographyTokens.footnote,
              styles.centered,
              { color: theme.colors.mutedText },
            ]}
          >
            {AppConstants.legal.interpretationDisclaimer}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroStage: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  heroBackdropImage: {
    position: 'absolute',
    top: -12,
    left: -18,
    right: -18,
    width: undefined,
  },
  writeActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
  writeButtonGrow: {
    flex: 1,
    width: undefined,
  },
  heroOverlay: {
    paddingHorizontal: SpacingTokens.md,
    paddingBottom: SpacingTokens.lg,
    gap: SpacingTokens.md,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 36,
    paddingHorizontal: SpacingTokens.sm,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: RadiusTokens.pill,
  },
  modePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
    paddingHorizontal: SpacingTokens.sm,
    paddingVertical: SpacingTokens.xxs + 2,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
  },
  orbSpacer: {
    height: 205,
  },
  heroCopy: {
    gap: SpacingTokens.xs,
    paddingHorizontal: SpacingTokens.sm,
  },
  lowerSection: {
    paddingHorizontal: SpacingTokens.md,
    gap: SpacingTokens.lg,
    paddingTop: SpacingTokens.xs,
  },
  centered: {
    textAlign: 'center',
  },
  cardGrid: {
    flexDirection: 'row',
    gap: SpacingTokens.sm,
  },
  gridHalf: {
    flex: 1,
  },
  featureCard: {
    overflow: 'hidden',
    borderRadius: RadiusTokens.xl,
  },
  thumbWrap: {
    width: '100%',
    height: 112,
    position: 'relative',
  },
  featureThumb: {
    width: '100%',
    height: '100%',
  },
  featureText: {
    padding: SpacingTokens.sm,
    gap: 2,
  },
  wideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  wideThumb: {
    width: 56,
    height: 56,
    borderRadius: RadiusTokens.md,
  },
  wideText: {
    flex: 1,
    gap: 2,
  },
  latestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  latestMoodDot: {
    width: 10,
    height: 10,
    borderRadius: RadiusTokens.pill,
  },
  latestCopy: {
    flex: 1,
    gap: 2,
  },
  countBadge: {
    minWidth: 26,
    height: 24,
    paddingHorizontal: SpacingTokens.xs,
    borderRadius: RadiusTokens.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
