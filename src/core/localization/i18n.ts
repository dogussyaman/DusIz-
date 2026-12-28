import * as Localization from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import tr from './tr.json';

function detectInitialLanguage(): 'tr' | 'en' {
  const locales = Localization.getLocales?.() ?? [];
  const primaryCode = locales[0]?.languageCode?.toLowerCase();
  if (primaryCode === 'en') {
    return 'en';
  }
  return 'tr';
}

export function getActiveLocaleTag(): string {
  const locales = Localization.getLocales?.() ?? [];
  return locales[0]?.languageTag ?? i18n.language ?? 'tr-TR';
}

if (!i18n.isInitialized) {
  // eslint-disable-next-line import/no-named-as-default-member
  void i18n.use(initReactI18next).init({
    resources: {
      tr: { translation: tr },
      en: { translation: en },
    },
    lng: detectInitialLanguage(),
    fallbackLng: 'tr',
    interpolation: {
      escapeValue: false,
    },
  });
}

export default i18n;
