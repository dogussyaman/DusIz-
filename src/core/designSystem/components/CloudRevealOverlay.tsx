import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  StyleSheet,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { DreamAssets } from '../assets';
import { useAppTheme } from '../theme/ThemeProvider';

interface CloudLayerConfig {
  id: string;
  /** Center X position relative to screen width (0–1). */
  cx: number;
  /** Center Y position relative to screen height (0–1). */
  cy: number;
  /** Width multiplier relative to screen width. */
  widthRatio: number;
  /** Horizontal travel multiplier on exit relative to screen width. */
  driftX: number;
  /** Vertical travel multiplier on exit relative to screen height. */
  driftY: number;
  /** Scale expansion while dispersing outward. */
  endScale: number;
  /** Mirrors the cloud horizontally for natural variation. */
  flipX: boolean;
  /** Subtle static rotation in degrees. */
  rotateDeg: number;
  /** Starting opacity multiplier (0–1). */
  baseOpacity: number;
  /** Normalized progress (0–1) at which this cloud reaches full transparency. */
  fadeEnd: number;
}

const CLOUD_ASPECT_RATIO = 1.45;
const MIN_CLOUDS = 5;
const MAX_CLOUDS = 10;

const CLOUD_LAYERS: CloudLayerConfig[] = [
  // Center hero clouds — open first smoothly to reveal the page core
  {
    id: 'center-left',
    cx: 0.25,
    cy: 0.45,
    widthRatio: 1.28,
    driftX: -0.92,
    driftY: -0.05,
    endScale: 1.18,
    flipX: false,
    rotateDeg: -4,
    baseOpacity: 0.96,
    fadeEnd: 0.86,
  },
  {
    id: 'center-right',
    cx: 0.76,
    cy: 0.5,
    widthRatio: 1.3,
    driftX: 0.92,
    driftY: 0.05,
    endScale: 1.2,
    flipX: true,
    rotateDeg: 3,
    baseOpacity: 0.96,
    fadeEnd: 0.88,
  },
  // Upper canopy
  {
    id: 'top-left',
    cx: 0.16,
    cy: 0.14,
    widthRatio: 1.22,
    driftX: -0.82,
    driftY: -0.24,
    endScale: 1.14,
    flipX: true,
    rotateDeg: 6,
    baseOpacity: 0.94,
    fadeEnd: 0.92,
  },
  {
    id: 'top-right',
    cx: 0.84,
    cy: 0.17,
    widthRatio: 1.24,
    driftX: 0.84,
    driftY: -0.22,
    endScale: 1.16,
    flipX: false,
    rotateDeg: -5,
    baseOpacity: 0.94,
    fadeEnd: 0.94,
  },
  // Lower blanket
  {
    id: 'bottom-left',
    cx: 0.22,
    cy: 0.82,
    widthRatio: 1.32,
    driftX: -0.86,
    driftY: 0.24,
    endScale: 1.16,
    flipX: false,
    rotateDeg: 3,
    baseOpacity: 0.95,
    fadeEnd: 0.93,
  },
  {
    id: 'bottom-right',
    cx: 0.8,
    cy: 0.78,
    widthRatio: 1.3,
    driftX: 0.86,
    driftY: 0.22,
    endScale: 1.18,
    flipX: true,
    rotateDeg: -4,
    baseOpacity: 0.95,
    fadeEnd: 0.95,
  },
  // Extra depth puffs (used when cloudCount >= 7)
  {
    id: 'upper-mid',
    cx: 0.5,
    cy: 0.27,
    widthRatio: 1.12,
    driftX: 0.1,
    driftY: -0.45,
    endScale: 1.22,
    flipX: false,
    rotateDeg: 2,
    baseOpacity: 0.9,
    fadeEnd: 0.82,
  },
  {
    id: 'lower-mid',
    cx: 0.52,
    cy: 0.65,
    widthRatio: 1.14,
    driftX: -0.12,
    driftY: 0.44,
    endScale: 1.22,
    flipX: true,
    rotateDeg: -3,
    baseOpacity: 0.9,
    fadeEnd: 0.84,
  },
  {
    id: 'far-left',
    cx: 0.04,
    cy: 0.52,
    widthRatio: 1.0,
    driftX: -0.76,
    driftY: -0.06,
    endScale: 1.12,
    flipX: true,
    rotateDeg: -7,
    baseOpacity: 0.88,
    fadeEnd: 0.96,
  },
  {
    id: 'far-right',
    cx: 0.96,
    cy: 0.42,
    widthRatio: 1.02,
    driftX: 0.76,
    driftY: 0.06,
    endScale: 1.12,
    flipX: false,
    rotateDeg: 6,
    baseOpacity: 0.88,
    fadeEnd: 0.96,
  },
];

export interface CloudRevealOverlayProps {
  /** Number of layered cloud puffs to disperse (clamped between 5 and 10). Default: 6. */
  cloudCount?: number;
  /** Total duration of the parting reveal animation in milliseconds. Default: 2200. */
  durationMs?: number;
  /** Replays the cloud reveal each time the screen gains navigation focus. Default: true. */
  replayOnFocus?: boolean;
  /** Override cloud image source for custom themes/screens. */
  source?: ImageSourcePropType;
  /** Disables the overlay completely when false. Default: true. */
  enabled?: boolean;
  /** Optional callback invoked after the clouds finish parting. */
  onComplete?: () => void;
}

/**
 * Reusable full-screen atmospheric cloud-parting reveal overlay.
 * Stays pre-mounted after focus to avoid re-decoding PNG textures and runs entirely
 * on the native driver so transitions remain silky smooth without sudden pop-out.
 */
export function CloudRevealOverlay({
  cloudCount = 6,
  durationMs = 2200,
  replayOnFocus = true,
  source = DreamAssets.cloudPuff,
  enabled = true,
  onComplete,
}: CloudRevealOverlayProps): React.JSX.Element | null {
  const theme = useAppTheme();
  const { width, height } = useWindowDimensions();
  const [progress] = useState(() => new Animated.Value(0));
  const [reduceMotion, setReduceMotion] = useState(false);
  const hasPlayedOnceRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabledFlag) => {
        if (active) {
          setReduceMotion(enabledFlag);
        }
      })
      .catch(() => {
        // Ignore platform lookup failures and fall back to animated reveal.
      });
    return () => {
      active = false;
    };
  }, []);

  const clouds = useMemo(() => {
    const clampedCount = Math.max(MIN_CLOUDS, Math.min(MAX_CLOUDS, Math.round(cloudCount)));
    return CLOUD_LAYERS.slice(0, clampedCount);
  }, [cloudCount]);

  useFocusEffect(
    useCallback(() => {
      if (!enabled || reduceMotion) {
        progress.stopAnimation();
        progress.setValue(1);
        return undefined;
      }

      if (!replayOnFocus && hasPlayedOnceRef.current) {
        return undefined;
      }

      hasPlayedOnceRef.current = true;
      progress.stopAnimation();
      progress.setValue(0);

      // Gentle 40ms lead lets the tab transition settle on its first frame before parting begins.
      const animation = Animated.sequence([
        Animated.delay(40),
        Animated.timing(progress, {
          toValue: 1,
          duration: durationMs,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]);

      animation.start(({ finished }) => {
        if (finished) {
          onCompleteRef.current?.();
        }
      });

      return () => {
        animation.stop();
      };
    }, [durationMs, enabled, progress, reduceMotion, replayOnFocus]),
  );

  if (!enabled || reduceMotion) {
    return null;
  }

  const mistOpacity = progress.interpolate({
    inputRange: [0, 0.25, 0.55, 0.8, 1],
    outputRange: [1, 0.82, 0.42, 0.08, 0],
    extrapolate: 'clamp',
  });

  const mistColors: readonly [string, string, string] = theme.isDark
    ? [
        'rgba(226, 222, 245, 0.34)',
        'rgba(24, 22, 38, 0.68)',
        'rgba(226, 222, 245, 0.28)',
      ]
    : [
        'rgba(255, 255, 255, 0.90)',
        'rgba(246, 244, 252, 0.84)',
        'rgba(255, 255, 255, 0.92)',
      ];

  const themeOpacityFactor = theme.isDark ? 0.56 : 1;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay]}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: mistOpacity }]}>
        <LinearGradient
          colors={mistColors}
          locations={[0, 0.5, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {clouds.map((cloud) => {
        const cloudWidth = width * cloud.widthRatio;
        const cloudHeight = cloudWidth / CLOUD_ASPECT_RATIO;
        const left = width * cloud.cx - cloudWidth / 2;
        const top = height * cloud.cy - cloudHeight / 2;

        const translateX = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, width * cloud.driftX],
        });
        const translateY = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, height * cloud.driftY],
        });
        const scale = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [1, cloud.endScale],
        });
        const opacity = progress.interpolate({
          inputRange: [0, cloud.fadeEnd * 0.45, cloud.fadeEnd * 0.78, cloud.fadeEnd, 1],
          outputRange: [
            cloud.baseOpacity * themeOpacityFactor,
            cloud.baseOpacity * 0.72 * themeOpacityFactor,
            cloud.baseOpacity * 0.25 * themeOpacityFactor,
            0,
            0,
          ],
          extrapolate: 'clamp',
        });

        return (
          <Animated.View
            key={cloud.id}
            style={[
              styles.cloudWrap,
              {
                width: cloudWidth,
                height: cloudHeight,
                left,
                top,
                opacity,
                transform: [
                  { translateX },
                  { translateY },
                  { scale },
                  { scaleX: cloud.flipX ? -1 : 1 },
                  { rotate: `${cloud.rotateDeg}deg` },
                ],
              },
            ]}
          >
            <Image
              source={source}
              resizeMode="contain"
              fadeDuration={0}
              style={styles.cloudImage}
            />
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    overflow: 'hidden',
    zIndex: 50,
  },
  cloudWrap: {
    position: 'absolute',
  },
  cloudImage: {
    width: '100%',
    height: '100%',
  },
});
