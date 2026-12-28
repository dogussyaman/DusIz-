import { Canvas, Fill, Shader, Skia, useClock } from '@shopify/react-native-skia';
import React, { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import {
  Easing,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { SpacingTokens } from '../spacing/spacingTokens';
import { useAppTheme } from '../theme/ThemeProvider';
import { TypographyTokens } from '../typography/typographyTokens';

export type DreamOrbState = 'idle' | 'listening' | 'analyzing' | 'complete';

export interface DreamOrbProps {
  /** Visual animation state of the orb. Default: 'idle'. */
  state?: DreamOrbState;
  /** Diameter of the central liquid-glass sphere in logical pixels. Default: 210. */
  size?: number;
  /** Optional real-time normalized microphone amplitude (0–1) for live voice reactivity. */
  audioLevel?: number;
  /** Optional primary status caption shown beneath the orb. */
  label?: string;
  /** Optional secondary description shown under the label. */
  sublabel?: string;
  /** Allows disabling continuous motion when needed. Default: true. */
  animated?: boolean;
}

/**
 * Procedural 3D-lit liquid glass AI orb shader written in SkSL.
 * Features:
 * - Domain-warped 4-octave rotational FBM fluid plasma inside a pseudo-3D sphere
 * - Organic speech-envelope harmonic surface displacement during listening
 * - Chromatic dispersion Fresnel rim lighting & dual softbox specular reflections
 * - Swirling 3D equatorial prism ribbons during analyzing state
 * - Premultiplied alpha outer bloom + acoustic energy wavefronts
 */
const ORB_SHADER_SOURCE = `
uniform float uTime;
uniform float2 uResolution;
uniform float uListenMix;
uniform float uAnalyzeMix;
uniform float uCompleteMix;
uniform float uVoice;
uniform float uDarkMode;

float hash21(float2 p) {
  p = fract(p * float2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(float2 p) {
  float2 i = floor(p);
  float2 f = fract(p);
  float2 u = f * f * (3.0 - 2.0 * f);

  float a = hash21(i);
  float b = hash21(i + float2(1.0, 0.0));
  float c = hash21(i + float2(0.0, 1.0));
  float d = hash21(i + float2(1.0, 1.0));

  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float2 rot2(float2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return float2(c * p.x - s * p.y, s * p.x + c * p.y);
}

float fbm(float2 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amp * vnoise(p);
    p = rot2(p, 0.58) * 2.03 + float2(1.7, 9.2);
    amp *= 0.5;
  }
  return value;
}

// Smooth domain-warped fluid density sampled inside curved sphere coordinates
float fluidPattern(float2 sp, float t, float swirl) {
  float2 p = rot2(sp, swirl);
  float2 q = float2(
    fbm(p * 1.45 + float2(t * 0.24, -t * 0.16)),
    fbm(p * 1.45 + float2(-t * 0.20, t * 0.28) + float2(3.1, 1.7))
  );
  float2 r = float2(
    fbm(p * 1.75 + 2.15 * q + float2(t * 0.14, 1.2)),
    fbm(p * 1.75 + 1.95 * q + float2(-1.4, -t * 0.18))
  );
  return fbm(p * 1.55 + 1.9 * r + float2(t * 0.08, -t * 0.06));
}

half4 main(float2 fragCoord) {
  float minRes = min(uResolution.x, uResolution.y);
  float2 uv = (fragCoord - 0.5 * uResolution) / max(minRes, 1.0);
  float dist = length(uv);
  float angle = atan(uv.y, uv.x);

  // Subtle breathing + voice reactivity
  float breath = sin(uTime * 1.35) * 0.008;
  float voicePulse = uVoice * uListenMix * 0.022;
  float baseRadius = 0.305 + breath + voicePulse + uCompleteMix * 0.012;

  // Organic multi-harmonic silhouette ripple (alive in listening & analyzing)
  float waveListen =
    (sin(angle * 3.0 + uTime * 2.6) * 0.45 +
     sin(angle * 5.0 - uTime * 3.4) * 0.35 +
     sin(angle * 2.0 + uTime * 1.7) * 0.20) * (0.006 + uVoice * 0.018);
  float waveAnalyze =
    (sin(angle * 4.0 - uTime * 3.1) * 0.55 +
     cos(angle * 6.0 + uTime * 2.2) * 0.45) * 0.009;
  float edgeWarp = waveListen * uListenMix + waveAnalyze * uAnalyzeMix;

  float R = baseRadius + edgeWarp;
  float sphereSDF = dist - R;

  // Smooth antialiased sphere mask
  float sphereMask = smoothstep(0.008, -0.008, sphereSDF);

  // Color palettes tailored per state (rich contrast on both light & dark canvases)
  // Idle: calm luminous twilight violet / periwinkle / pearl peach
  float3 idleDeep = mix(float3(0.30, 0.24, 0.62), float3(0.24, 0.19, 0.56), uDarkMode);
  float3 idleMid  = float3(0.56, 0.46, 0.90);
  float3 idleHigh = float3(0.96, 0.78, 0.74);

  // Listening: alive lavender / electric rose-coral / warm peach plasma
  float3 listenDeep = float3(0.36, 0.20, 0.64);
  float3 listenMid  = float3(0.84, 0.42, 0.68);
  float3 listenHigh = float3(0.99, 0.82, 0.68);

  // Analyzing: deep celestial indigo / shimmering amethyst / champagne gold filaments
  float3 analyzeDeep = float3(0.16, 0.15, 0.48);
  float3 analyzeMid  = float3(0.52, 0.38, 0.92);
  float3 analyzeHigh = float3(0.96, 0.80, 0.48);

  // Complete: serene opal teal-mint / soft lavender / crisp pearl
  float3 doneDeep = float3(0.18, 0.48, 0.46);
  float3 doneMid  = float3(0.38, 0.76, 0.66);
  float3 doneHigh = float3(0.84, 0.92, 0.96);

  float3 colDeep = idleDeep;
  float3 colMid  = idleMid;
  float3 colHigh = idleHigh;

  colDeep = mix(colDeep, listenDeep, uListenMix);
  colMid  = mix(colMid,  listenMid,  uListenMix);
  colHigh = mix(colHigh, listenHigh, uListenMix);

  colDeep = mix(colDeep, analyzeDeep, uAnalyzeMix);
  colMid  = mix(colMid,  analyzeMid,  uAnalyzeMix);
  colHigh = mix(colHigh, analyzeHigh, uAnalyzeMix);

  colDeep = mix(colDeep, doneDeep, uCompleteMix);
  colMid  = mix(colMid,  doneMid,  uCompleteMix);
  colHigh = mix(colHigh, doneHigh, uCompleteMix);

  // Time speed scales smoothly by state
  float t = uTime * (0.72 + uListenMix * 0.65 + uAnalyzeMix * 1.15);
  float swirl = uAnalyzeMix * uTime * 0.45 + uListenMix * sin(uTime * 0.7) * 0.25;

  // Pseudo-3D sphere normal & spherical coordinate mapping
  float2 pNorm = uv / max(R, 0.001);
  float r2 = clamp(dot(pNorm, pNorm), 0.0, 1.0);
  float z = sqrt(max(1.0 - r2, 0.0));
  float3 N = normalize(float3(pNorm, max(z, 0.001)));
  float3 V = float3(0.0, 0.0, 1.0);

  // Refracted internal fluid coordinates with chromatic dispersion near limb
  float refractScale = 0.78 + (1.0 - z) * 0.48;
  float2 fluidUV = pNorm * refractScale;
  float dispersion = (0.025 + uAnalyzeMix * 0.032 + uListenMix * 0.02) * pow(max(1.0 - z, 0.0), 1.4);

  float fR = fluidPattern(fluidUV + pNorm * dispersion, t, swirl);
  float fG = fluidPattern(fluidUV, t, swirl);
  float fB = fluidPattern(fluidUV - pNorm * dispersion, t, swirl);

  // Silky multi-tone color mapping inside sphere
  float3 baseR = mix(colDeep, colMid, smoothstep(0.18, 0.68, fR));
  float3 baseG = mix(colDeep, colMid, smoothstep(0.18, 0.68, fG));
  float3 baseB = mix(colDeep, colMid, smoothstep(0.18, 0.68, fB));
  float3 orbColor = float3(baseR.r, baseG.g, baseB.b);

  // Warm luminous silk crests
  float highlightBand = smoothstep(0.48, 0.86, fG);
  orbColor = mix(orbColor, colHigh, highlightBand * (0.72 + uVoice * uListenMix * 0.24));

  // Fine glowing caustic energy filaments (especially mesmerizing in analyzing mode)
  float filament = pow(clamp(1.0 - abs(fG - 0.52) * 3.8, 0.0, 1.0), 5.0);
  float filamentBoost = 0.28 + uAnalyzeMix * 0.85 + uListenMix * (0.35 + uVoice * 0.45);
  orbColor += mix(colHigh, float3(1.0, 0.98, 0.95), 0.45) * filament * filamentBoost * (0.55 + 0.45 * z);

  // Subtle internal curved ambient depth (darker velvet interior near bottom-right)
  float3 keyDir = normalize(float3(-0.48, -0.56, 0.72));
  float diffuse = clamp(dot(N, keyDir), 0.0, 1.0);
  float innerDepth = mix(0.68, 1.12, diffuse);
  orbColor *= innerDepth;

  // Dual physical glass specular softbox reflections
  float3 H1 = normalize(keyDir + V);
  float specPrimary = pow(max(dot(N, H1), 0.0), 38.0);
  float specBroad = pow(max(dot(N, H1), 0.0), 7.0);

  float3 bounceDir = normalize(float3(0.55, 0.62, 0.52));
  float3 H2 = normalize(bounceDir + V);
  float specBounce = pow(max(dot(N, H2), 0.0), 12.0);

  // Iridescent Fresnel crystal rim
  float fresnel = pow(max(1.0 - z, 0.0), 2.5);
  float sharpRim = pow(max(1.0 - z, 0.0), 6.2);
  float3 rimTint = mix(
    colHigh,
    float3(0.95, 0.92, 1.0),
    0.45 + 0.35 * sin(angle * 2.0 + uTime * 1.4)
  );
  orbColor += rimTint * fresnel * (0.62 + uDarkMode * 0.25);
  orbColor += float3(1.0, 0.98, 1.0) * sharpRim * 0.68;

  // Apply crisp glossy reflections on top of glass surface
  orbColor += float3(1.0, 0.99, 1.0) * (specPrimary * 0.92 + specBroad * 0.22);
  orbColor += mix(colHigh, float3(0.92, 0.88, 1.0), 0.5) * specBounce * 0.26;

  // Subtle internal pearl core glow during listening (reacts to voice)
  float coreGlow = exp(-r2 * 3.2) * (0.14 + uListenMix * (0.16 + uVoice * 0.32));
  orbColor += mix(colHigh, float3(1.0), 0.65) * coreGlow;

  // Outer atmospheric bloom halo
  float outDist = max(sphereSDF, 0.0);
  float bloomStrength = mix(0.46, 0.68, uDarkMode) + uListenMix * (0.18 + uVoice * 0.22) + uAnalyzeMix * 0.14;
  float bloom = exp(-outDist * 13.5) * bloomStrength;
  float3 bloomColor = mix(colMid, colHigh, 0.38);

  // Subtle ambient contact shadow underneath in light mode for grounded floating feel
  float2 shadowUV = uv - float2(0.0, baseRadius * 1.16);
  float shadowDist = length(float2(shadowUV.x * 1.25, shadowUV.y * 4.4));
  float dropShadow = exp(-shadowDist * 10.0) * (1.0 - uDarkMode) * 0.22;

  // Listening mode shader-native acoustic energy wavefronts (2 smooth staggered rings)
  float waveSum = 0.0;
  for (int k = 0; k < 2; k++) {
    float phase = fract(uTime * 0.48 + float(k) * 0.5);
    float ringR = R + phase * (0.15 + uVoice * 0.05);
    float ringThickness = 0.008 + phase * 0.014;
    float ringDiff = (dist - ringR) / ringThickness;
    float ringMask = exp(-(ringDiff * ringDiff));
    float ringFade = smoothstep(0.0, 0.18, phase) * (1.0 - smoothstep(0.35, 1.0, phase));
    waveSum += ringMask * ringFade * (0.42 + uVoice * 0.38);
  }
  waveSum *= uListenMix;

  // Analyzing mode 3D equatorial prism ribbon orbiting across the orb
  float orbitVal = 0.0;
  if (uAnalyzeMix > 0.01) {
    float2 o1 = rot2(uv, uTime * 0.55);
    float e1 = length(float2(o1.x / (R * 1.24), o1.y / (R * 0.34)));
    float d1 = (e1 - 1.0) / 0.055;
    float band1 = exp(-(d1 * d1));
    float shimmer1 = 0.55 + 0.45 * sin(atan(o1.y, o1.x) * 2.0 - uTime * 3.8);
    float depth1 = smoothstep(-0.08, 0.08, o1.y);

    float2 o2 = rot2(uv, -uTime * 0.42 + 1.05);
    float e2 = length(float2(o2.x / (R * 1.18), o2.y / (R * 0.28)));
    float d2 = (e2 - 1.0) / 0.05;
    float band2 = exp(-(d2 * d2));
    float shimmer2 = 0.55 + 0.45 * cos(atan(o2.y, o2.x) * 2.0 + uTime * 3.2);
    float depth2 = smoothstep(-0.08, 0.08, o2.y);

    orbitVal = (band1 * shimmer1 * mix(0.28, 0.95, depth1) +
                band2 * shimmer2 * mix(0.22, 0.78, depth2)) * uAnalyzeMix;
  }

  // Composite back-to-front with proper premultiplied alpha
  float3 shadowCol = float3(0.32, 0.26, 0.52);
  float outAlpha = clamp(bloom + waveSum * 0.65 + dropShadow, 0.0, 1.0);
  float3 outCol = mix(
    shadowCol,
    bloomColor,
    clamp((bloom + waveSum * 0.65) / max(outAlpha, 0.001), 0.0, 1.0)
  );
  // Boost energy ring luminosity
  outCol = mix(outCol, colHigh, clamp(waveSum * 0.85, 0.0, 1.0));

  // Front orbital glow pass blends over the outer edge / sphere
  float3 orbitCol = mix(colHigh, float3(1.0, 0.97, 0.90), 0.45);
  float3 compCol = mix(outCol * outAlpha, orbColor, sphereMask);
  float compAlpha = mix(outAlpha, 1.0, sphereMask);

  // Add front prism orbit ribbons smoothly
  float frontOrbitAlpha = clamp(orbitVal * 0.72, 0.0, 0.85);
  compCol += orbitCol * frontOrbitAlpha;
  compAlpha = clamp(compAlpha + frontOrbitAlpha * (1.0 - compAlpha), 0.0, 1.0);

  // Enforce strict premultiplied alpha invariant (rgb <= a) for iOS Metal
  float3 finalRGB = clamp(compCol, 0.0, compAlpha);
  return half4(finalRGB, compAlpha);
}
`;

const ORB_RUNTIME_EFFECT = Skia.RuntimeEffect.Make(ORB_SHADER_SOURCE);

/**
 * Photorealistic GPU-rendered liquid glass AI orb powered by React Native Skia (SkSL)
 * and Reanimated UI-thread uniform interpolation.
 */
export function DreamOrb({
  state = 'idle',
  size = 210,
  audioLevel,
  label,
  sublabel,
  animated = true,
}: DreamOrbProps): React.JSX.Element {
  const theme = useAppTheme();
  const [reduceMotion, setReduceMotion] = useState(false);

  const clock = useClock();
  const listenMix = useSharedValue(state === 'listening' ? 1 : 0);
  const analyzeMix = useSharedValue(state === 'analyzing' ? 1 : 0);
  const completeMix = useSharedValue(state === 'complete' ? 1 : 0);
  const externalVoice = useSharedValue(audioLevel ?? -1);
  const darkMode = useSharedValue(theme.isDark ? 1 : 0);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((flag) => {
        if (active) {
          setReduceMotion(flag);
        }
      })
      .catch(() => {
        // Keep animated default if platform lookup fails.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timingConfig = {
      duration: 680,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    };
    listenMix.value = withTiming(state === 'listening' ? 1 : 0, timingConfig);
    analyzeMix.value = withTiming(state === 'analyzing' ? 1 : 0, timingConfig);
    completeMix.value = withTiming(state === 'complete' ? 1 : 0, timingConfig);
  }, [analyzeMix, completeMix, listenMix, state]);

  useEffect(() => {
    externalVoice.value =
      audioLevel == null ? -1 : Math.max(0, Math.min(1, audioLevel));
  }, [audioLevel, externalVoice]);

  useEffect(() => {
    darkMode.value = withTiming(theme.isDark ? 1 : 0, { duration: 400 });
  }, [darkMode, theme.isDark]);

  const stageSize = useMemo(() => Math.round(size * 1.62), [size]);
  const shouldAnimate = animated && !reduceMotion;

  const uniforms = useDerivedValue(() => {
    const elapsedSec = shouldAnimate ? clock.value / 1000 : 1.25;
    // Organic speech cadence envelope when no live microphone audioLevel is supplied
    const simulatedVoice =
      Math.max(
        0,
        Math.sin(elapsedSec * 3.1) * 0.42 +
          Math.sin(elapsedSec * 5.7 + 1.1) * 0.34 +
          Math.sin(elapsedSec * 1.45 - 0.6) * 0.24,
      ) * 0.85;

    const voice =
      externalVoice.value >= 0 ? externalVoice.value : simulatedVoice;

    return {
      uTime: elapsedSec,
      uResolution: [stageSize, stageSize],
      uListenMix: listenMix.value,
      uAnalyzeMix: analyzeMix.value,
      uCompleteMix: completeMix.value,
      uVoice: voice,
      uDarkMode: darkMode.value,
    };
  }, [shouldAnimate, stageSize]);

  return (
    <View style={styles.wrapper}>
      <View style={{ width: stageSize, height: stageSize }}>
        {ORB_RUNTIME_EFFECT ? (
          <Canvas style={styles.canvas}>
            <Fill>
              <Shader source={ORB_RUNTIME_EFFECT} uniforms={uniforms} />
            </Fill>
          </Canvas>
        ) : (
          <View
            style={[
              styles.fallbackWrap,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                left: (stageSize - size) / 2,
                top: (stageSize - size) / 2,
              },
            ]}
          >
            <LinearGradient
              colors={[
                theme.colors.primaryAccent,
                theme.colors.secondaryAccent,
                theme.colors.peachAccent,
              ]}
              style={StyleSheet.absoluteFill}
            />
          </View>
        )}
      </View>

      {label || sublabel ? (
        <View style={styles.captionBlock}>
          {label ? (
            <Text
              style={[
                TypographyTokens.title3,
                styles.centeredText,
                { color: theme.colors.primaryText },
              ]}
            >
              {label}
            </Text>
          ) : null}
          {sublabel ? (
            <Text
              style={[
                TypographyTokens.subheadline,
                styles.centeredText,
                { color: theme.colors.secondaryText },
              ]}
            >
              {sublabel}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: SpacingTokens.md,
  },
  canvas: {
    flex: 1,
  },
  fallbackWrap: {
    position: 'absolute',
    overflow: 'hidden',
  },
  captionBlock: {
    alignItems: 'center',
    gap: SpacingTokens.xs,
    paddingHorizontal: SpacingTokens.lg,
  },
  centeredText: {
    textAlign: 'center',
  },
});
