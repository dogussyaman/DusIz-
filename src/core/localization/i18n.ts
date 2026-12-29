import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import tr from './tr.json';

export const APP_LANGUAGE = 'tr' as const;
export const APP_LOCALE_TAG = 'tr-TR' as const;
export const DEFAULT_NAMESPACE = 'translation' as const;

export function getActiveLocaleTag(): string {
  return APP_LOCALE_TAG;
}

function ensureTurkishBundle(): void {
  // Always keep the in-memory bundle in sync across Fast Refresh / hot reloads.
  i18n.addResourceBundle(APP_LANGUAGE, DEFAULT_NAMESPACE, tr, true, true);
  if (i18n.language !== APP_LANGUAGE) {
    void i18n.changeLanguage(APP_LANGUAGE);
  }
}

if (!i18n.isInitialized) {
  // eslint-disable-next-line import/no-named-as-default-member
  void i18n.use(initReactI18next).init({
    resources: {
      [APP_LANGUAGE]: { [DEFAULT_NAMESPACE]: tr },
    },
    lng: APP_LANGUAGE,
    fallbackLng: APP_LANGUAGE,
    supportedLngs: [APP_LANGUAGE],
    defaultNS: DEFAULT_NAMESPACE,
    returnEmptyString: false,
    interpolation: {
      escapeValue: false,
    },
  });
} else {
  ensureTurkishBundle();
}

export default i18n;
