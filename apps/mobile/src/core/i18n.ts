import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import bg from '../../locales/bg.json';
import en from '../../locales/en.json';

export const languages = ['en', 'bg'] as const;
export type Language = (typeof languages)[number];

/** Bulgarian when the phone prefers it, English otherwise. */
export function deviceLanguage(): Language {
  return getLocales()[0]?.languageCode === 'bg' ? 'bg' : 'en';
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, bg: { translation: bg } },
  lng: deviceLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
