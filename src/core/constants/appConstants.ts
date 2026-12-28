import i18n from '../localization/i18n';

/** Single source of truth for application-wide non-UI constants. */
export const AppConstants = {
  brand: {
    /** Temporary working title until the final trademarked brand name is chosen. */
    defaultDisplayName: 'Rüya Rehberi',
    codeName: 'DreamGuide',
  },
  legal: {
    /** Computed getter so runtime locale switches always return the active language. */
    get interpretationDisclaimer(): string {
      return i18n.t('disclaimer.symbolicInterpretation');
    },
  },
  defaults: {
    /** Stable owner identifier used strictly for offline local persistence before Auth exists. */
    localUserId: 'local-guest',
  },
  tables: {
    profiles: 'profiles',
    dreams: 'dreams',
    dreamAnalyses: 'dream_analyses',
    dreamFavorites: 'dream_favorites',
    subscriptions: 'subscriptions',
  },
  validation: {
    minDreamTitleLength: 2,
    maxDreamTitleLength: 120,
    minDreamContentLength: 10,
    maxDreamContentLength: 5000,
  },
} as const;
