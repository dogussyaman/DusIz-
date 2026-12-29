export interface ThemeColors {
  primaryBackground: string;
  secondaryBackground: string;
  cardBackground: string;
  elevatedSurface: string;
  subtleBorder: string;
  glassBorder: string;
  primaryAccent: string;
  secondaryAccent: string;
  peachAccent: string;
  coralAccent: string;
  goldAccent: string;
  primaryText: string;
  secondaryText: string;
  mutedText: string;
  onAccent: string;
  darkPill: string;
  onDarkPill: string;
  softLavenderSurface: string;
  softPeachSurface: string;
  glassOverlay: string;
  bgGradientStops: readonly [string, string, string, string];
  heroScrimColor: string;
  heroGradientTop: string;
  heroGradientMid: string;
  heroGradientBottom: string;
  heroVeilStart: string;
  heroVeilMid: string;
  shadowColor: string;
  tabIndicatorColor: string;
  success: string;
  error: string;
  tabBarSurface: string;
}

/**
 * Luminous Pastel Aura palette (primary Light theme preserving DreamGuide identity).
 * `secondaryText` stays `#645F85` for stronger WCAG readability on soft surfaces.
 */
export const auraLightColors: ThemeColors = {
  primaryBackground: '#F6F4FC',
  secondaryBackground: '#EFECF8',
  cardBackground: 'rgba(255, 255, 255, 0.78)',
  elevatedSurface: '#FFFFFF',
  subtleBorder: '#E7E2F2',
  glassBorder: 'rgba(255, 255, 255, 0.82)',
  primaryAccent: '#8F7CE8',
  secondaryAccent: '#B5A5F2',
  peachAccent: '#F6C8BA',
  coralAccent: '#F18D9E',
  goldAccent: '#EBC27D',
  primaryText: '#2D2A4A',
  secondaryText: '#645F85',
  mutedText: '#8F8AA8',
  onAccent: '#171625',
  darkPill: '#36335A',
  onDarkPill: '#FFFFFF',
  softLavenderSurface: 'rgba(143, 124, 232, 0.14)',
  softPeachSurface: 'rgba(246, 200, 186, 0.42)',
  glassOverlay: 'rgba(255, 255, 255, 0.72)',
  bgGradientStops: ['#F6F4FC', '#F3EEFC', '#F8F1F5', '#F6F4FC'],
  heroScrimColor: 'rgba(246, 244, 252, 0)',
  heroGradientTop: 'rgba(246, 244, 252, 0)',
  heroGradientMid: 'rgba(246, 244, 252, 0.56)',
  heroGradientBottom: 'rgba(246, 244, 252, 0.94)',
  heroVeilStart: 'rgba(181, 165, 242, 0.24)',
  heroVeilMid: 'rgba(246, 200, 186, 0.14)',
  shadowColor: '#8F7CE8',
  tabIndicatorColor: 'rgba(143, 124, 232, 0.16)',
  success: '#5EB89B',
  error: '#E07A8C',
  tabBarSurface: 'rgba(255, 255, 255, 0.94)',
};

/**
 * Automatic System Dark palette aligned with DreamGuide's calm pastel-aura identity.
 * `onDarkPill` stays light (`#F5F2FF`) for `#393451`, while `onAccent` uses `#171625`
 * for high legibility on bright lavender/peach primary buttons.
 */
export const darkColors: ThemeColors = {
  primaryBackground: '#171625',
  secondaryBackground: '#201E32',
  cardBackground: 'rgba(41, 38, 61, 0.80)',
  elevatedSurface: '#29263D',
  subtleBorder: '#3A3650',
  glassBorder: 'rgba(169, 154, 255, 0.18)',
  primaryAccent: '#A99AFF',
  secondaryAccent: '#C3B7FF',
  peachAccent: '#D7A79A',
  coralAccent: '#ED8FA1',
  goldAccent: '#E0BA7B',
  primaryText: '#F5F2FF',
  secondaryText: '#B5B0C9',
  mutedText: '#8C86A6',
  onAccent: '#171625',
  darkPill: '#393451',
  onDarkPill: '#F5F2FF',
  softLavenderSurface: 'rgba(169, 154, 255, 0.18)',
  softPeachSurface: 'rgba(215, 167, 154, 0.22)',
  glassOverlay: 'rgba(41, 38, 61, 0.72)',
  bgGradientStops: ['#171625', '#1C1A2D', '#211E33', '#171625'],
  heroScrimColor: 'rgba(23, 22, 37, 0.22)',
  heroGradientTop: 'rgba(23, 22, 37, 0.14)',
  heroGradientMid: 'rgba(23, 22, 37, 0.48)',
  heroGradientBottom: 'rgba(23, 22, 37, 0.96)',
  heroVeilStart: 'rgba(169, 154, 255, 0.18)',
  heroVeilMid: 'rgba(215, 167, 154, 0.12)',
  shadowColor: '#090812',
  tabIndicatorColor: 'rgba(169, 154, 255, 0.22)',
  success: '#74C9AC',
  error: '#F08A9B',
  tabBarSurface: 'rgba(32, 30, 50, 0.96)',
};

export const ColorTokens = auraLightColors;
