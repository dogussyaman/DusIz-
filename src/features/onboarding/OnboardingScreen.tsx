import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DreamAssets } from '@/core/designSystem/assets';
import { PrimaryButton } from '@/core/designSystem/components';
import {
  ComponentMetrics,
  RadiusTokens,
  SpacingTokens,
} from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';
import { TypographyTokens } from '@/core/designSystem/typography/typographyTokens';
import { useDependencies } from '@/di/DependencyProvider';

interface OnboardingStepItem {
  id: string;
  image: ImageSourcePropType;
  eyebrowKey: string;
  titlePrimaryKey: string;
  titleAccentKey: string;
  descriptionKey: string;
}

const ONBOARDING_STEPS: OnboardingStepItem[] = [
  {
    id: 'welcome',
    image: DreamAssets.orbHero,
    eyebrowKey: 'onboarding.steps.welcome.eyebrow',
    titlePrimaryKey: 'onboarding.steps.welcome.titlePrimary',
    titleAccentKey: 'onboarding.steps.welcome.titleAccent',
    descriptionKey: 'onboarding.steps.welcome.description',
  },
  {
    id: 'journal',
    image: DreamAssets.onboardingJournal,
    eyebrowKey: 'onboarding.steps.journal.eyebrow',
    titlePrimaryKey: 'onboarding.steps.journal.titlePrimary',
    titleAccentKey: 'onboarding.steps.journal.titleAccent',
    descriptionKey: 'onboarding.steps.journal.description',
  },
  {
    id: 'symbols',
    image: DreamAssets.onboardingSymbols,
    eyebrowKey: 'onboarding.steps.symbols.eyebrow',
    titlePrimaryKey: 'onboarding.steps.symbols.titlePrimary',
    titleAccentKey: 'onboarding.steps.symbols.titleAccent',
    descriptionKey: 'onboarding.steps.symbols.description',
  },
  {
    id: 'insights',
    image: DreamAssets.onboardingInsights,
    eyebrowKey: 'onboarding.steps.insights.eyebrow',
    titlePrimaryKey: 'onboarding.steps.insights.titlePrimary',
    titleAccentKey: 'onboarding.steps.insights.titleAccent',
    descriptionKey: 'onboarding.steps.insights.description',
  },
];

export function OnboardingScreen(): React.JSX.Element {
  const router = useRouter();
  const theme = useAppTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { environment } = useDependencies();

  const listRef = useRef<FlatList<OnboardingStepItem>>(null);
  const [scrollX] = useState(() => new Animated.Value(0));
  const [activeIndex, setActiveIndex] = useState(0);

  const isFirstStep = activeIndex === 0;
  const isLastStep = activeIndex === ONBOARDING_STEPS.length - 1;

  const finishOnboarding = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  }, [router]);

  const scrollToStep = useCallback(
    (index: number) => {
      const bounded = Math.max(0, Math.min(index, ONBOARDING_STEPS.length - 1));
      listRef.current?.scrollToOffset({ offset: bounded * width, animated: true });
      setActiveIndex(bounded);
    },
    [width],
  );

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const nextIndex = Math.round(event.nativeEvent.contentOffset.x / Math.max(width, 1));
      if (nextIndex !== activeIndex) {
        setActiveIndex(Math.max(0, Math.min(nextIndex, ONBOARDING_STEPS.length - 1)));
      }
    },
    [activeIndex, width],
  );

  const onScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
    { useNativeDriver: false },
  );

  const footerReservedHeight = insets.bottom + 148;

  const renderSlide = useCallback(
    ({ item }: { item: OnboardingStepItem }) => (
      <View style={[styles.slide, { width, height }]}>
        <Image
          source={item.image}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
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

        <LinearGradient
          pointerEvents="none"
          colors={[
            theme.colors.heroGradientMid,
            theme.colors.heroGradientTop,
            theme.colors.heroGradientTop,
          ]}
          locations={[0, 0.2, 0.35]}
          style={StyleSheet.absoluteFill}
        />

        <LinearGradient
          pointerEvents="none"
          colors={[
            theme.colors.heroGradientTop,
            theme.colors.heroGradientMid,
            theme.colors.primaryBackground,
          ]}
          locations={[0.42, 0.64, 0.84]}
          style={StyleSheet.absoluteFill}
        />

        <View style={[styles.copyContainer, { paddingBottom: footerReservedHeight }]}>
          <Text style={[TypographyTokens.caption, { color: theme.colors.primaryAccent }]}>
            {t(item.eyebrowKey)}
          </Text>
          <View style={styles.headlineGroup}>
            <Text style={[TypographyTokens.title1, { color: theme.colors.primaryText }]}>
              {t(item.titlePrimaryKey)}
            </Text>
            <Text style={[TypographyTokens.title1, { color: theme.colors.primaryAccent }]}>
              {t(item.titleAccentKey)}
            </Text>
          </View>
          <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
            {t(item.descriptionKey)}
          </Text>
        </View>
      </View>
    ),
    [footerReservedHeight, height, t, theme, width],
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.primaryBackground }]}>
      <Animated.FlatList
        ref={listRef}
        data={ONBOARDING_STEPS}
        keyExtractor={(item) => item.id}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
      />

      <View
        pointerEvents="box-none"
        style={[
          styles.topBar,
          {
            paddingTop: insets.top + SpacingTokens.md,
          },
        ]}
      >
        <View style={styles.brandRow}>
          <Image source={DreamAssets.appIcon} style={styles.brandIcon} />
          <Text style={[TypographyTokens.headline, { color: theme.colors.primaryText }]}>
            {environment.brandDisplayName}
          </Text>
        </View>

        {!isLastStep ? (
          <Pressable
            onPress={finishOnboarding}
            accessibilityRole="button"
            hitSlop={10}
            style={({ pressed }) => [styles.skipButton, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={[TypographyTokens.subheadline, { color: theme.colors.secondaryText }]}>
              {t('onboarding.skip')}
            </Text>
          </Pressable>
        ) : (
          <View style={styles.skipPlaceholder} />
        )}
      </View>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + SpacingTokens.lg,
          },
        ]}
      >
        <View
          style={styles.indicatorRow}
          accessibilityLabel={t('onboarding.stepLabel', {
            current: activeIndex + 1,
            total: ONBOARDING_STEPS.length,
          })}
        >
          {ONBOARDING_STEPS.map((step, index) => {
            const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
            const dotWidth = scrollX.interpolate({
              inputRange,
              outputRange: [8, 26, 8],
              extrapolate: 'clamp',
            });
            const dotOpacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.35, 1, 0.35],
              extrapolate: 'clamp',
            });

            return (
              <Pressable
                key={step.id}
                onPress={() => scrollToStep(index)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t('onboarding.stepLabel', {
                  current: index + 1,
                  total: ONBOARDING_STEPS.length,
                })}
              >
                <Animated.View
                  style={[
                    styles.dot,
                    {
                      width: dotWidth,
                      opacity: dotOpacity,
                      backgroundColor: theme.colors.primaryAccent,
                    },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>

        <View style={styles.ctaRow}>
          {!isFirstStep ? (
            <Pressable
              onPress={() => scrollToStep(activeIndex - 1)}
              accessibilityRole="button"
              accessibilityLabel={t('onboarding.back')}
              style={({ pressed }) => [
                styles.backButton,
                {
                  backgroundColor: theme.colors.elevatedSurface,
                  borderColor: theme.colors.subtleBorder,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <Ionicons
                name="arrow-back"
                size={ComponentMetrics.iconSizeMedium}
                color={theme.colors.primaryText}
              />
            </Pressable>
          ) : null}

          <PrimaryButton
            title={isLastStep ? t('onboarding.cta') : t('onboarding.next')}
            icon={isLastStep ? 'sparkles-outline' : 'arrow-forward'}
            style={styles.primaryGrow}
            onPress={() => {
              if (isLastStep) {
                finishOnboarding();
              } else {
                scrollToStep(activeIndex + 1);
              }
            }}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  slide: {
    justifyContent: 'flex-end',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: SpacingTokens.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  skipButton: {
    paddingVertical: SpacingTokens.xs,
    paddingHorizontal: SpacingTokens.sm,
  },
  skipPlaceholder: {
    width: 44,
    height: 32,
  },
  copyContainer: {
    paddingHorizontal: SpacingTokens.lg,
    gap: SpacingTokens.xs,
  },
  headlineGroup: {
    gap: 2,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: SpacingTokens.lg,
    gap: SpacingTokens.lg,
  },
  indicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
  dot: {
    height: 7,
    borderRadius: RadiusTokens.pill,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  backButton: {
    width: ComponentMetrics.buttonHeight,
    height: ComponentMetrics.buttonHeight,
    borderRadius: RadiusTokens.pill,
    borderWidth: ComponentMetrics.borderWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryGrow: {
    flex: 1,
    width: undefined,
  },
});
