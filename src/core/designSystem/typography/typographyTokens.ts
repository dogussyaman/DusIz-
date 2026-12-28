import type { TextStyle } from 'react-native';

/**
 * Centralized typography scale aligned with system fonts (SF Pro on iOS / Roboto on Android).
 * Supports Turkish diacritics and Dynamic Type / font scaling.
 */
export const TypographyTokens: Record<string, TextStyle> = {
  display: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  title1: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  title2: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
  },
  title3: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '500',
  },
  headline: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
  body: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '400',
  },
  bodyEmphasis: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '500',
  },
  callout: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '400',
  },
  subheadline: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '400',
  },
  footnote: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400',
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  badge: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
  },
};
