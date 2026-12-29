import { BlurMask, Canvas, Circle } from '@shopify/react-native-skia';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { RadiusTokens, SpacingTokens } from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';
import { TypographyTokens } from '../typography/typographyTokens';
import { DreamOrb, type DreamOrbState } from './DreamOrb';

export interface LaunchSplashOverlayProps {
  /** Orb'ların altında harf harf yazılan marka adı. */
  brandName: string;
  /** İsimden sonra beliren alt başlık. */
  tagline: string;
  /** Kapanış bitince bir kez çağrılır. */
  onFinish: () => void;
}

/** Genel tempo: büyüdükçe her şey yavaşlar. */
const PACE = 1;
const t = (ms: number) => Math.round(ms * PACE);

const HERO_DELAY = 200;
const HERO_FALL = 850;
const HERO_BOUNCES = [72, 28, 10] as const;
const TYPE_START = 2500;
const CHAR_INTERVAL = 125;
const HOLD_AFTER_TYPE = 1600;
const EXIT_DURATION = 900;

type Tone = 'lavender' | 'peach' | 'coral' | 'gold' | 'soft';

interface DropletSpec {
  id: string;
  /** Merkeze göre yatay konum (ekran genişliği oranı). */
  x: number;
  size: number;
  delay: number;
  fall: number;
  bounces: readonly [number, number, number];
  /** Sekmelerden sonra süzülerek yükseldiği konum. */
  rest: number;
  drift: number;
  tone: Tone;
}

const DROPLETS: DropletSpec[] = [
  { id: 'far-left', x: -0.41, size: 18, delay: 520, fall: 780, bounces: [52, 20, 8], rest: -26, drift: -6, tone: 'soft' },
  { id: 'mid-left', x: -0.31, size: 30, delay: 80, fall: 800, bounces: [66, 25, 9], rest: -12, drift: -5, tone: 'peach' },
  { id: 'inner-left', x: -0.23, size: 14, delay: 820, fall: 720, bounces: [42, 16, 7], rest: -52, drift: -6, tone: 'gold' },
  { id: 'inner-right', x: 0.23, size: 16, delay: 680, fall: 740, bounces: [46, 18, 7], rest: -46, drift: 6, tone: 'coral' },
  { id: 'mid-right', x: 0.31, size: 28, delay: 340, fall: 810, bounces: [64, 24, 9], rest: -14, drift: 5, tone: 'lavender' },
  { id: 'far-right', x: 0.41, size: 20, delay: 940, fall: 790, bounces: [50, 19, 8], rest: -30, drift: 6, tone: 'peach' },
];

/**
 * Yerçekimli düşüş + 3 azalan sekme.
 * Sekme süresi yüksekliğin kareköküyle orantılıdır; ezilmeler çarpma anlarıyla eşzamanlıdır.
 */
function createDrop(fall: number, dropHeight: number, bounces: readonly number[]) {
  const gravityIn = Easing.in(Easing.quad);
  const gravityOut = Easing.out(Easing.quad);
  const soft = Easing.inOut(Easing.quad);
  const impact = t(80);

  const y: number[] = [withTiming(0, { duration: t(fall), easing: gravityIn })];
  const scaleX: number[] = [withTiming(0.9, { duration: t(fall), easing: gravityIn })];
  const scaleY: number[] = [withTiming(1.14, { duration: t(fall), easing: gravityIn })];
  const squashes = [0.76, 0.86, 0.93];
  let total = t(fall);

  bounces.forEach((height, i) => {
    const half = t(fall * Math.sqrt(height / dropHeight));
    const squash = squashes[i] ?? 0.95;
    const stretch = 1 + (1 - squash) * 0.25;
    const recover = Math.max(1, half - impact);

    y.push(
      withTiming(-height, { duration: half, easing: gravityOut }),
      withTiming(0, { duration: half, easing: gravityIn }),
    );
    scaleX.push(
      withTiming(2 - squash - 0.02, { duration: impact, easing: gravityOut }),
      withTiming(0.98, { duration: recover, easing: soft }),
      withTiming(2 - stretch, { duration: half, easing: soft }),
    );
    scaleY.push(
      withTiming(squash, { duration: impact, easing: gravityOut }),
      withTiming(1.02, { duration: recover, easing: soft }),
      withTiming(stretch, { duration: half, easing: soft }),
    );
    total += half * 2;
  });

  // Son temasta yumuşakça toparlanır
  scaleX.push(withTiming(1.05, { duration: impact }), withTiming(1, { duration: t(260) }));
  scaleY.push(withTiming(0.95, { duration: impact }), withTiming(1, { duration: t(260) }));

  return { y, scaleX, scaleY, total };
}

/** Çarpma anında zeminde yayılan ince dalga. Çizgi kalınlaşmasın diye asla 1x üstüne büyütülmez. */
function Ripple({
  progress,
  width,
  color,
}: {
  progress: SharedValue<number>;
  width: number;
  color: string;
}): React.JSX.Element {
  const style = useAnimatedStyle(() => {
    const scale = interpolate(progress.value, [0, 1], [0.15, 1]);
    return {
      opacity: interpolate(progress.value, [0, 0.08, 1], [0, 0.34, 0]),
      transform: [{ scaleX: scale }, { scaleY: scale * 0.26 }],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ripple,
        {
          width,
          height: width,
          borderRadius: width / 2,
          bottom: -width / 2,
          borderColor: color,
        },
        style,
      ]}
    />
  );
}

function DropletOrb({
  spec,
  screenWidth,
  startY,
  exitProgress,
  reduceMotion,
}: {
  spec: DropletSpec;
  screenWidth: number;
  startY: number;
  exitProgress: SharedValue<number>;
  reduceMotion: boolean;
}): React.JSX.Element {
  const theme = useAppTheme();
  const { colors: c } = theme;
  const palette: Record<Tone, readonly [string, string, string]> = {
    peach: [c.elevatedSurface, c.peachAccent, c.coralAccent],
    coral: [c.peachAccent, c.coralAccent, c.primaryAccent],
    gold: [c.elevatedSurface, c.goldAccent, c.peachAccent],
    soft: [c.elevatedSurface, c.secondaryAccent, c.primaryAccent],
    lavender: [c.elevatedSurface, c.secondaryAccent, c.primaryAccent],
  };

  const y = useSharedValue(reduceMotion ? spec.rest : startY);
  const x = useSharedValue(0);
  const scaleX = useSharedValue(1);
  const scaleY = useSharedValue(1);
  const opacity = useSharedValue(reduceMotion ? 0.92 : 0);
  const ripple = useSharedValue(0);
  const float = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;

    const drop = createDrop(spec.fall, -startY, spec.bounces);
    const delay = t(spec.delay);
    const settled = delay + drop.total;

    opacity.value = withDelay(delay, withTiming(0.95, { duration: t(280) }));
    scaleX.value = withDelay(delay, withSequence(...drop.scaleX));
    scaleY.value = withDelay(delay, withSequence(...drop.scaleY));
    y.value = withDelay(
      delay,
      withSequence(
        ...drop.y,
        withTiming(spec.rest, { duration: t(900), easing: Easing.inOut(Easing.cubic) }),
      ),
    );
    x.value = withDelay(
      delay + t(spec.fall),
      withTiming(spec.drift, { duration: drop.total, easing: Easing.out(Easing.cubic) }),
    );
    ripple.value = withDelay(
      delay + t(spec.fall),
      withTiming(1, { duration: t(1000), easing: Easing.out(Easing.cubic) }),
    );
    float.value = withDelay(
      settled + t(900),
      withRepeat(
        withSequence(
          withTiming(-4, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
          withTiming(4, { duration: 1600, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      ),
    );

    return () => {
      [y, x, scaleX, scaleY, opacity, ripple, float].forEach(cancelAnimation);
    };
  }, [float, opacity, reduceMotion, ripple, scaleX, scaleY, spec, startY, x, y]);

  const orbStyle = useAnimatedStyle(() => ({
    opacity: opacity.value * interpolate(exitProgress.value, [0, 0.8, 1], [1, 0.2, 0]),
    transform: [
      { translateX: x.value },
      {
        translateY:
          y.value +
          float.value +
          ((1 - scaleY.value) * spec.size) / 2 -
          exitProgress.value * 28,
      },
      { scaleX: scaleX.value },
      { scaleY: scaleY.value },
    ],
  }));

  return (
    <View
      pointerEvents="none"
      style={[styles.dropletAnchor, { transform: [{ translateX: spec.x * screenWidth }] }]}
    >
      <Ripple progress={ripple} width={spec.size * 3} color={c.primaryAccent} />
      <Animated.View
        style={[
          styles.dropletOrb,
          { width: spec.size, height: spec.size, borderRadius: spec.size / 2 },
          orbStyle,
        ]}
      >
        <LinearGradient
          colors={palette[spec.tone]}
          start={{ x: 0.2, y: 0.05 }}
          end={{ x: 0.85, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            styles.glint,
            {
              width: spec.size * 0.32,
              height: spec.size * 0.17,
              top: spec.size * 0.15,
              left: spec.size * 0.18,
            },
          ]}
        />
      </Animated.View>
    </View>
  );
}

export function LaunchSplashOverlay({
  brandName,
  tagline,
  onFinish,
}: LaunchSplashOverlayProps): React.JSX.Element {
  const theme = useAppTheme();
  const { width, height } = useWindowDimensions();
  // null: erişilebilirlik ayarı henüz okunmadı. Tüm animasyonlar aynı anda başlasın diye bekliyoruz.
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const [visibleCount, setVisibleCount] = useState(0);
  const [orbState, setOrbState] = useState<DreamOrbState>('idle');

  const safeBrandName = brandName.trim() || 'Rüya Rehberi';
  // NFC: ayrışık gelen ğ, ş, İ gibi harfler tek karakter olarak yazılır
  const characters = useMemo(() => Array.from(safeBrandName.normalize('NFC')), [safeBrandName]);

  const heroSize = Math.min(Math.round(width * 0.36), 146);
  const dropStartY = -Math.round(height * 0.56);

  const heroY = useSharedValue(dropStartY);
  const heroScaleX = useSharedValue(1);
  const heroScaleY = useSharedValue(1);
  const heroOpacity = useSharedValue(0);
  const heroFloat = useSharedValue(0);
  const heroRipple = useSharedValue(0);
  const heroRippleLate = useSharedValue(0);
  const cursorOpacity = useSharedValue(0);
  const underline = useSharedValue(0);
  const taglineProgress = useSharedValue(0);
  const exit = useSharedValue(0);
  const overlayOpacity = useSharedValue(1);

  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  const finishOnce = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinishRef.current();
  }, []);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((flag) => active && setReduceMotion(flag))
      .catch(() => active && setReduceMotion(false));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (reduceMotion === null) return;

    const timers: ReturnType<typeof setTimeout>[] = [];
    const schedule = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms));
    const close = (delay: number, duration: number) => {
      overlayOpacity.value = withDelay(
        delay,
        withTiming(0, { duration, easing: Easing.inOut(Easing.cubic) }, (finished) => {
          if (finished) scheduleOnRN(finishOnce);
        }),
      );
    };

    if (reduceMotion) {
      schedule(() => {
        setVisibleCount(characters.length);
        setOrbState('complete');
      }, 0);
      heroY.value = 0;
      heroOpacity.value = 1;
      underline.value = 1;
      taglineProgress.value = 1;
      close(1200, 400);
      schedule(finishOnce, 2200);
    } else {
      const drop = createDrop(HERO_FALL, -dropStartY, HERO_BOUNCES);
      const delay = t(HERO_DELAY);
      const impactAt = delay + t(HERO_FALL);

      heroOpacity.value = withDelay(delay, withTiming(1, { duration: t(300) }));
      heroY.value = withDelay(delay, withSequence(...drop.y));
      heroScaleX.value = withDelay(delay, withSequence(...drop.scaleX));
      heroScaleY.value = withDelay(delay, withSequence(...drop.scaleY));

      const rippleTiming = { duration: t(1300), easing: Easing.out(Easing.cubic) };
      heroRipple.value = withDelay(impactAt, withTiming(1, rippleTiming));
      heroRippleLate.value = withDelay(impactAt + t(200), withTiming(1, rippleTiming));

      heroFloat.value = withDelay(
        delay + drop.total + t(300),
        withRepeat(
          withSequence(
            withTiming(-6, { duration: 1700, easing: Easing.inOut(Easing.sin) }),
            withTiming(2, { duration: 1700, easing: Easing.inOut(Easing.sin) }),
          ),
          -1,
          true,
        ),
      );

      cursorOpacity.value = withDelay(
        t(TYPE_START - 400),
        withRepeat(
          withSequence(withTiming(1, { duration: 220 }), withTiming(0.1, { duration: 420 })),
          -1,
          true,
        ),
      );

      let elapsed = t(TYPE_START);
      characters.forEach((char, index) => {
        elapsed += t(char === ' ' ? 190 : CHAR_INTERVAL);
        schedule(() => setVisibleCount(index + 1), elapsed);
      });

      schedule(() => {
        setOrbState('complete');
        cancelAnimation(cursorOpacity);
        cursorOpacity.value = withTiming(0, { duration: t(500) });
        underline.value = withTiming(1, { duration: t(800), easing: Easing.out(Easing.cubic) });
        taglineProgress.value = withDelay(
          t(250),
          withTiming(1, { duration: t(700), easing: Easing.out(Easing.cubic) }),
        );
      }, elapsed + t(280));

      const exitAt = elapsed + t(HOLD_AFTER_TYPE);
      schedule(() => {
        exit.value = withTiming(1, {
          duration: t(EXIT_DURATION),
          easing: Easing.inOut(Easing.cubic),
        });
        close(t(150), t(EXIT_DURATION));
      }, exitAt);

      // Güvenlik ağı: splash asla takılı kalmasın
      schedule(finishOnce, exitAt + t(EXIT_DURATION) + 800);
    }

    return () => {
      timers.forEach(clearTimeout);
      [
        heroY, heroScaleX, heroScaleY, heroOpacity, heroFloat, heroRipple, heroRippleLate,
        cursorOpacity, underline, taglineProgress, exit, overlayOpacity,
      ].forEach(cancelAnimation);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [characters, reduceMotion]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: overlayOpacity.value }));

  const heroStyle = useAnimatedStyle(() => {
    const grow = interpolate(exit.value, [0, 1], [1, 1.12]);
    return {
      opacity: heroOpacity.value,
      transform: [
        { translateY: heroY.value + heroFloat.value + (1 - heroScaleY.value) * heroSize * 0.3 },
        { scaleX: heroScaleX.value * grow },
        { scaleY: heroScaleY.value * grow },
      ],
    };
  });

  const brandStyle = useAnimatedStyle(() => ({
    opacity: interpolate(exit.value, [0, 0.85, 1], [1, 0.15, 0]),
    transform: [{ translateY: exit.value * 12 }],
  }));
  const cursorStyle = useAnimatedStyle(() => ({ opacity: cursorOpacity.value }));
  const underlineStyle = useAnimatedStyle(() => ({
    opacity: underline.value,
    transform: [{ scaleX: underline.value }],
  }));
  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineProgress.value,
    transform: [{ translateY: (1 - taglineProgress.value) * 8 }],
  }));

  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${safeBrandName}. ${tagline}`}
      style={[StyleSheet.absoluteFill, styles.overlay, overlayStyle]}
    >
      <LinearGradient
        colors={theme.colors.bgGradientStops}
        locations={[0, 0.32, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Kenarı olmayan, tamamen dağılmış aura */}
      <Canvas pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Circle cx={width} cy={height * 0.08} r={width * 0.48} color={theme.colors.softLavenderSurface}>
          <BlurMask blur={80} style="normal" />
        </Circle>
        <Circle cx={0} cy={height * 0.92} r={width * 0.46} color={theme.colors.softPeachSurface}>
          <BlurMask blur={80} style="normal" />
        </Circle>
      </Canvas>

      <View style={styles.centerStage}>
        <View style={styles.bounceStage}>
          <Ripple progress={heroRipple} width={heroSize * 2.1} color={theme.colors.primaryAccent} />
          <Ripple progress={heroRippleLate} width={heroSize * 1.5} color={theme.colors.secondaryAccent} />

          {reduceMotion !== null &&
            DROPLETS.map((spec) => (
              <DropletOrb
                key={spec.id}
                spec={spec}
                screenWidth={width}
                startY={dropStartY}
                exitProgress={exit}
                reduceMotion={reduceMotion}
              />
            ))}

          <Animated.View
            pointerEvents="none"
            style={[{ marginBottom: -Math.round(heroSize * 0.31) }, heroStyle]}
          >
            <DreamOrb size={heroSize} state={orbState} animated={reduceMotion === false} />
          </Animated.View>
        </View>

        <Animated.View style={[styles.brandBlock, brandStyle]}>
          <View style={styles.typewriterRow}>
            <Text
              style={[TypographyTokens.display, styles.wordmark, { color: theme.colors.primaryText }]}
            >
              {characters.slice(0, visibleCount).join('')}
            </Text>
            <Animated.View
              style={[styles.cursor, { backgroundColor: theme.colors.primaryAccent }, cursorStyle]}
            />
          </View>

          <Animated.View style={underlineStyle}>
            {/* Uçları eriyen ince ışık */}
            <LinearGradient
              colors={['transparent', theme.colors.primaryAccent, 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.underline}
            />
          </Animated.View>

          <Animated.Text
            style={[
              TypographyTokens.subheadline,
              styles.tagline,
              { color: theme.colors.secondaryText },
              taglineStyle,
            ]}
          >
            {tagline}
          </Animated.Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { zIndex: 999, elevation: 999, overflow: 'hidden' },
  centerStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: SpacingTokens.xxl,
    gap: SpacingTokens.xl,
  },
  bounceStage: {
    width: '100%',
    height: 220,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  ripple: { position: 'absolute', borderWidth: 1.5 },
  dropletAnchor: { position: 'absolute', bottom: 0, alignItems: 'center' },
  // Bilinçli olarak border, shadow ve elevation yok
  dropletOrb: { overflow: 'hidden' },
  glint: {
    position: 'absolute',
    borderRadius: RadiusTokens.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    transform: [{ rotate: '-28deg' }],
  },
  brandBlock: {
    alignItems: 'center',
    gap: SpacingTokens.sm,
    minHeight: 88,
    paddingHorizontal: SpacingTokens.lg,
  },
  typewriterRow: { flexDirection: 'row', alignItems: 'center', minHeight: 42 },
  wordmark: { fontWeight: '600', letterSpacing: -0.3, textAlign: 'center' },
  cursor: { width: 2, height: 28, marginLeft: 3, borderRadius: RadiusTokens.pill },
  underline: { width: 112, height: 1.5 },
  tagline: { textAlign: 'center' },
});
