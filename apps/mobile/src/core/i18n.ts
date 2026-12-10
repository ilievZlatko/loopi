import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import bg from '../../locales/bg.json';
import de from '../../locales/de.json';
import en from '../../locales/en.json';
import uk from '../../locales/uk.json';
import { isLanguage, type Language } from './locale';

export { languages, type Language } from './locale';

/** The phone's language when Loopi has it, English otherwise. */
export function deviceLanguage(): Language {
  const code = getLocales()[0]?.languageCode;
  return isLanguage(code) ? code : 'en';
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    bg: { translation: bg },
    uk: { translation: uk },
    de: { translation: de },
  },
  lng: deviceLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
