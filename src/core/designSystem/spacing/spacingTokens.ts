/** Centralized spacing, corner radius, metrics, opacity, and animation tokens. */

export const SpacingTokens = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const RadiusTokens = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const ComponentMetrics = {
  buttonHeight: 52,
  secondaryButtonHeight: 48,
  iconButtonSize: 44,
  textFieldMinHeight: 50,
  textEditorMinHeight: 140,
  avatarSmall: 36,
  avatarMedium: 52,
  avatarLarge: 76,
  tabBarHeight: 68,
  borderWidth: 1,
  iconSizeSmall: 16,
  iconSizeMedium: 20,
  iconSizeLarge: 28,
} as const;

export const OpacityTokens = {
  disabled: 0.55,
  cardBorder: 0.65,
  divider: 0.7,
  glassFill: 0.68,
  glassBorderPrimary: 0.35,
  glassBorderSecondary: 0.35,
  tabBarBackground: 0.96,
} as const;

export const AnimationTokens = {
  tabSwitchDurationMs: 200,
} as const;
