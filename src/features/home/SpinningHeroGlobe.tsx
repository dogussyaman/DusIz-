import {
  Canvas,
  Fill,
  ImageShader,
  Shader,
  Skia,
  useClock,
  useImage,
} from '@shopify/react-native-skia';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';

const ORB_TEXTURE_SOURCE: number = require('../../../assets/images/concepts/dream-orb-texture.jpg');

export type GlobeSpinDirection = 'right' | 'left';

/**
 * True 3D Y-axis rotating glass globe shader (SkSL).
 * Wraps the inner sky/moon/cloud texture seamlessly around a sphere rotating
 * horizontally (left or right) while keeping specular glass lighting and rim fixed.
 */
const GLOBE_SHADER_SOURCE = `
uniform shader uImage;
uniform float uSize;
uniform float uAngle;
uniform float uDarkMode;

const float PI = 3.14159265359;

half4 main(float2 fragCoord) {
  float halfSize = max(uSize * 0.5, 1.0);
  float2 p = (fragCoord - float2(halfSize)) / (halfSize * 0.992);
  float r2 = dot(p, p);
  float r = sqrt(r2);

  // Smooth antialiased circular sphere mask
  float alpha = smoothstep(1.0, 0.985, r);
  if (alpha <= 0.001) {
    return half4(0.0);
  }

  // Exact 3D unit sphere normal
  float z = sqrt(max(1.0 - min(r2, 1.0), 0.0));
  float3 N = normalize(float3(p.x, p.y, max(z, 0.001)));
  float3 V = float3(0.0, 0.0, 1.0);

  // Spherical Y-axis projection (rotates horizontally around vertical axis — upright world!)
  float lon = atan(p.x, max(z, 0.0001)) + uAngle;
  float lat = asin(clamp(p.y, -1.0, 1.0));

  // Seamless ping-pong mirror longitude wrap so there is never a hard seam at 360°
  float rawU = lon / (PI * 1.45) + 0.5;
  float wrappedU = abs(fract(rawU * 0.5) * 2.0 - 1.0);
  float v = lat / PI + 0.5;

  // Inset into pure interior pixels of dream-orb-texture.jpg to avoid corner rim sheen
  float margin = 0.065;
  float2 sampleUV = float2(
    mix(margin, 1.0 - margin, wrappedU),
    mix(margin, 1.0 - margin, v)
  );

  // Subtle glass refraction pull near the curved edge
  float3 texCol = uImage.eval(sampleUV * uSize).rgb;

  // Slight spherical curvature depth shading (stationary overhead-left light source)
  float3 keyDir = normalize(float3(-0.46, -0.58, 0.68));
  float diffuse = clamp(dot(N, keyDir), 0.0, 1.0);
  float shade = mix(0.76, 1.08, diffuse);
  float3 color = texCol * shade;

  // Fixed crystal glass Fresnel rim (stays stationary while the world spins inside)
  float fresnel = pow(max(1.0 - z, 0.0), 2.6);
  float sharpRim = pow(max(1.0 - z, 0.0), 6.0);
  float3 rimTint = mix(
    float3(0.92, 0.88, 1.0),
    float3(1.0, 0.90, 0.86),
    smoothstep(-0.6, 0.8, p.y)
  );
  color += rimTint * fresnel * mix(0.42, 0.54, uDarkMode);
  color += float3(1.0, 0.99, 1.0) * sharpRim * 0.56;

  // Fixed dual softbox glass specular reflections
  float3 H1 = normalize(keyDir + V);
  float specTight = pow(max(dot(N, H1), 0.0), 34.0);
  float specSoft = pow(max(dot(N, H1), 0.0), 7.5);
  color += float3(1.0, 0.99, 1.0) * (specTight * 0.72 + specSoft * 0.16);

  float3 bounceDir = normalize(float3(0.54, 0.62, 0.55));
  float3 H2 = normalize(bounceDir + V);
  float specBounce = pow(max(dot(N, H2), 0.0), 11.0);
  color += float3(0.98, 0.90, 0.86) * specBounce * 0.22;

  // Enforce strict premultiplied alpha invariant (rgb <= a) for iOS Metal
  float3 finalRGB = clamp(color, 0.0, 1.0) * alpha;
  return half4(finalRGB, alpha);
}
`;

const GLOBE_RUNTIME_EFFECT = Skia.RuntimeEffect.Make(GLOBE_SHADER_SOURCE);

export interface SpinningHeroGlobeProps {
  diameter: number;
  direction: GlobeSpinDirection;
  left: number;
  top: number;
}

export function SpinningHeroGlobe({
  diameter,
  direction,
  left,
  top,
}: SpinningHeroGlobeProps): React.JSX.Element | null {
  const theme = useAppTheme();
  const orbImage = useImage(ORB_TEXTURE_SOURCE);
  const clock = useClock();
  const darkMode = useSharedValue(theme.isDark ? 1 : 0);
  const dirSign = useSharedValue(direction === 'right' ? -1 : 1);

  useEffect(() => {
    darkMode.value = withTiming(theme.isDark ? 1 : 0, { duration: 350 });
  }, [darkMode, theme.isDark]);

  useEffect(() => {
    // Negative angle moves front-facing surface left -> right ("Sağa"), positive moves right -> left ("Sola").
    dirSign.value = direction === 'right' ? -1 : 1;
  }, [dirSign, direction]);

  const uniforms = useDerivedValue(() => ({
    uSize: diameter,
    uAngle: (clock.value / 1000) * 0.52 * dirSign.value,
    uDarkMode: darkMode.value,
  }), [diameter]);

  if (!GLOBE_RUNTIME_EFFECT || !orbImage) {
    return null;
  }

  return (
    <View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          width: diameter,
          height: diameter,
          borderRadius: diameter / 2,
          left,
          top,
        },
      ]}
    >
      <Canvas style={styles.canvas}>
        <Fill>
          <Shader source={GLOBE_RUNTIME_EFFECT} uniforms={uniforms}>
            <ImageShader
              image={orbImage}
              fit="fill"
              x={0}
              y={0}
              width={diameter}
              height={diameter}
              tx="clamp"
              ty="clamp"
            />
          </Shader>
        </Fill>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    overflow: 'hidden',
  },
  canvas: {
    flex: 1,
  },
});
