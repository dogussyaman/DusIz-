import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ComponentMetrics, RadiusTokens } from '@/core/designSystem/spacing/spacingTokens';
import { useAppTheme } from '@/core/designSystem/theme/ThemeProvider';

export interface ExploreVisualMeta {
  icon: keyof typeof Ionicons.glyphMap;
  lightGradient: readonly [string, string];
  darkGradient: readonly [string, string];
  lightTint: string;
  darkTint: string;
  borderLight: string;
  borderDark: string;
}

const DEFAULT_SCIENCE_VISUAL: ExploreVisualMeta = {
  icon: 'moon-outline',
  lightGradient: ['#ECE7FC', '#DDD4FA'],
  darkGradient: ['#36305E', '#2A254D'],
  lightTint: '#6B56D6',
  darkTint: '#C8BDFF',
  borderLight: 'rgba(143, 124, 232, 0.25)',
  borderDark: 'rgba(195, 183, 255, 0.28)',
};

const DEFAULT_SYMBOL_VISUAL: ExploreVisualMeta = {
  icon: 'sparkles-outline',
  lightGradient: ['#FBEBE6', '#F4D8CE'],
  darkGradient: ['#4A3544', '#38293A'],
  lightTint: '#C06D5E',
  darkTint: '#F5C4B6',
  borderLight: 'rgba(241, 141, 158, 0.26)',
  borderDark: 'rgba(246, 200, 186, 0.28)',
};

const VISUALS_BY_SLUG: Record<string, ExploreVisualMeta> = {
  // --- Sleep Science Articles ---
  'rem-ve-nrem-uykusu': {
    icon: 'eye-outline',
    lightGradient: ['#E8E3FC', '#D6CEFB'],
    darkGradient: ['#352F60', '#262148'],
    lightTint: '#6A52D9',
    darkTint: '#C8BDFF',
    borderLight: 'rgba(143, 124, 232, 0.28)',
    borderDark: 'rgba(195, 183, 255, 0.3)',
  },
  'ruyalarin-olusumu': {
    icon: 'color-wand-outline',
    lightGradient: ['#EAE2FD', '#F4E4F8'],
    darkGradient: ['#3D2E5E', '#2B244B'],
    lightTint: '#7C53D4',
    darkTint: '#D8BFFF',
    borderLight: 'rgba(143, 124, 232, 0.26)',
    borderDark: 'rgba(204, 178, 255, 0.3)',
  },
  'ruyalari-hatirlama-ve-unutma': {
    icon: 'journal-outline',
    lightGradient: ['#E3EEFC', '#DCE4FA'],
    darkGradient: ['#28385B', '#23284A'],
    lightTint: '#4869BA',
    darkTint: '#AEC7FF',
    borderLight: 'rgba(99, 132, 214, 0.26)',
    borderDark: 'rgba(160, 190, 255, 0.28)',
  },
  'duygular-ve-ruyalar': {
    icon: 'heart-outline',
    lightGradient: ['#FCE6EC', '#F9DAE2'],
    darkGradient: ['#4F2D42', '#392338'],
    lightTint: '#C95A76',
    darkTint: '#F7AFC0',
    borderLight: 'rgba(241, 141, 158, 0.28)',
    borderDark: 'rgba(241, 141, 158, 0.32)',
  },
  'uyku-ve-hafiza': {
    icon: 'bulb-outline',
    lightGradient: ['#FBF1DE', '#F5E4C4'],
    darkGradient: ['#4B3E2E', '#362D2A'],
    lightTint: '#B27C28',
    darkTint: '#F3D28F',
    borderLight: 'rgba(235, 194, 125, 0.35)',
    borderDark: 'rgba(235, 194, 125, 0.32)',
  },
  kabuslar: {
    icon: 'thunderstorm-outline',
    lightGradient: ['#E4E6F5', '#D6D8EC'],
    darkGradient: ['#302D4F', '#23213B'],
    lightTint: '#55528D',
    darkTint: '#B9B6EB',
    borderLight: 'rgba(100, 95, 145, 0.26)',
    borderDark: 'rgba(175, 170, 230, 0.28)',
  },
  'tekrarlayan-ruyalar': {
    icon: 'repeat-outline',
    lightGradient: ['#E2F2EE', '#D4EAE5'],
    darkGradient: ['#234043', '#1E3138'],
    lightTint: '#2E8070',
    darkTint: '#8CD8C4',
    borderLight: 'rgba(94, 184, 155, 0.3)',
    borderDark: 'rgba(116, 201, 172, 0.3)',
  },
  'uyku-donguleri': {
    icon: 'time-outline',
    lightGradient: ['#E6E9FB', '#E8E1FA'],
    darkGradient: ['#2D335B', '#2A254B'],
    lightTint: '#5762C4',
    darkTint: '#B8C1FF',
    borderLight: 'rgba(114, 124, 214, 0.26)',
    borderDark: 'rgba(172, 182, 255, 0.28)',
  },

  // --- Dream Symbols ---
  'su-ve-deniz': {
    icon: 'water-outline',
    lightGradient: ['#E0F2FA', '#D3E5F9'],
    darkGradient: ['#1E3E59', '#212E4F'],
    lightTint: '#2E78B0',
    darkTint: '#8FD0FA',
    borderLight: 'rgba(72, 158, 224, 0.28)',
    borderDark: 'rgba(130, 198, 250, 0.32)',
  },
  yilan: {
    icon: 'pulse-outline',
    lightGradient: ['#E4F3EA', '#D4E9DE'],
    darkGradient: ['#214238', '#1F3331'],
    lightTint: '#2E7D5C',
    darkTint: '#8AD9B3',
    borderLight: 'rgba(84, 175, 134, 0.28)',
    borderDark: 'rgba(120, 210, 168, 0.3)',
  },
  ucmak: {
    icon: 'paper-plane-outline',
    lightGradient: ['#EAE7FD', '#F9E6E2'],
    darkGradient: ['#36315E', '#422E44'],
    lightTint: '#6E5CC9',
    darkTint: '#CFC4FF',
    borderLight: 'rgba(143, 124, 232, 0.26)',
    borderDark: 'rgba(198, 186, 255, 0.3)',
  },
  dusmek: {
    icon: 'arrow-down-circle-outline',
    lightGradient: ['#E9E5F7', '#F2E3EC'],
    darkGradient: ['#342B52', '#3F283D'],
    lightTint: '#6E51A8',
    darkTint: '#CDB5F5',
    borderLight: 'rgba(130, 102, 190, 0.25)',
    borderDark: 'rgba(190, 165, 240, 0.28)',
  },
  kovalanmak: {
    icon: 'footsteps-outline',
    lightGradient: ['#FCE9E2', '#F8D8CE'],
    darkGradient: ['#4F2F34', '#3D2631'],
    lightTint: '#C25E4C',
    darkTint: '#F5B5A6',
    borderLight: 'rgba(224, 122, 110, 0.28)',
    borderDark: 'rgba(240, 168, 152, 0.3)',
  },
  'dis-dokulmesi': {
    icon: 'diamond-outline',
    lightGradient: ['#EFF0FA', '#E4E5F2'],
    darkGradient: ['#333352', '#282740'],
    lightTint: '#646796',
    darkTint: '#C9CCF0',
    borderLight: 'rgba(128, 130, 180, 0.26)',
    borderDark: 'rgba(190, 192, 235, 0.28)',
  },
  olum: {
    icon: 'hourglass-outline',
    lightGradient: ['#ECE8F5', '#F3E5E9'],
    darkGradient: ['#3A304F', '#38293A'],
    lightTint: '#6B5580',
    darkTint: '#D4C2E6',
    borderLight: 'rgba(132, 108, 156, 0.25)',
    borderDark: 'rgba(195, 178, 220, 0.28)',
  },
  bebek: {
    icon: 'flower-outline',
    lightGradient: ['#FDF0EC', '#FBE3E6'],
    darkGradient: ['#4F3340', '#3E2B3D'],
    lightTint: '#C66A80',
    darkTint: '#F7C2CF',
    borderLight: 'rgba(241, 141, 158, 0.28)',
    borderDark: 'rgba(247, 194, 207, 0.3)',
  },
  ev: {
    icon: 'home-outline',
    lightGradient: ['#FAF0E4', '#F2E0CE'],
    darkGradient: ['#4B3931', '#382B2B'],
    lightTint: '#A97343',
    darkTint: '#EDC59E',
    borderLight: 'rgba(215, 167, 120, 0.32)',
    borderDark: 'rgba(225, 180, 140, 0.3)',
  },
  kapi: {
    icon: 'key-outline',
    lightGradient: ['#FAF2E0', '#EFE3F7'],
    darkGradient: ['#4A3D30', '#342C52'],
    lightTint: '#9C7A33',
    darkTint: '#EDD294',
    borderLight: 'rgba(224, 186, 123, 0.32)',
    borderDark: 'rgba(235, 198, 130, 0.3)',
  },
  orman: {
    icon: 'leaf-outline',
    lightGradient: ['#E5F4EC', '#D6ECDC'],
    darkGradient: ['#234237', '#20332C'],
    lightTint: '#2E7B54',
    darkTint: '#93D9B0',
    borderLight: 'rgba(78, 170, 120, 0.28)',
    borderDark: 'rgba(130, 210, 164, 0.3)',
  },
  hayvanlar: {
    icon: 'paw-outline',
    lightGradient: ['#F9EDE3', '#F3DED0'],
    darkGradient: ['#483630', '#362A29'],
    lightTint: '#A86B43',
    darkTint: '#EBC2A2',
    borderLight: 'rgba(210, 152, 112, 0.3)',
    borderDark: 'rgba(222, 172, 136, 0.28)',
  },
  ates: {
    icon: 'flame-outline',
    lightGradient: ['#FCECE0', '#FBDAD6'],
    darkGradient: ['#54312C', '#402530'],
    lightTint: '#CC5A3B',
    darkTint: '#FFB396',
    borderLight: 'rgba(235, 120, 92, 0.3)',
    borderDark: 'rgba(250, 156, 124, 0.32)',
  },
  araba: {
    icon: 'car-outline',
    lightGradient: ['#E4EEFA', '#DCE2F6'],
    darkGradient: ['#283857', '#26294A'],
    lightTint: '#4866AD',
    darkTint: '#AFC6FA',
    borderLight: 'rgba(104, 132, 206, 0.26)',
    borderDark: 'rgba(160, 185, 248, 0.28)',
  },
  merdiven: {
    icon: 'layers-outline',
    lightGradient: ['#ECE7FA', '#E5E2F4'],
    darkGradient: ['#363059', '#2A2746'],
    lightTint: '#6B58C2',
    darkTint: '#C8BFFF',
    borderLight: 'rgba(143, 124, 232, 0.26)',
    borderDark: 'rgba(195, 183, 255, 0.28)',
  },
};

export function getExploreVisual(
  slug: string,
  kind: 'science' | 'symbol',
): ExploreVisualMeta {
  return (
    VISUALS_BY_SLUG[slug] ??
    (kind === 'science' ? DEFAULT_SCIENCE_VISUAL : DEFAULT_SYMBOL_VISUAL)
  );
}

/**
 * Curated pastel-aura gradient medallion representing each dream symbol or sleep science topic.
 */
export function ExploreEmblem({
  slug,
  kind,
  size = 52,
}: {
  slug: string;
  kind: 'science' | 'symbol';
  size?: number;
}): React.JSX.Element {
  const theme = useAppTheme();
  const visual = getExploreVisual(slug, kind);
  const iconSize = Math.round(size * 0.44);
  const borderRadius = Math.round(size * 0.32);

  return (
    <View
      style={[
        styles.outer,
        {
          width: size,
          height: size,
          borderRadius,
          borderColor: theme.isDark ? visual.borderDark : visual.borderLight,
        },
      ]}
    >
      <LinearGradient
        colors={theme.isDark ? visual.darkGradient : visual.lightGradient}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        pointerEvents="none"
        colors={
          theme.isDark
            ? ['rgba(255, 255, 255, 0.14)', 'rgba(255, 255, 255, 0)']
            : ['rgba(255, 255, 255, 0.65)', 'rgba(255, 255, 255, 0)']
        }
        start={{ x: 0.25, y: 0 }}
        end={{ x: 0.75, y: 0.6 }}
        style={StyleSheet.absoluteFill}
      />
      <Ionicons
        name={visual.icon}
        size={iconSize}
        color={theme.isDark ? visual.darkTint : visual.lightTint}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: ComponentMetrics.borderWidth,
  },
});

export const EXPLORE_HERO_RADIUS = RadiusTokens.xl;
