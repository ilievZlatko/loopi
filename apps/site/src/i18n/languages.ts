/** Every language has its own address: /bg, /en, /uk and /de. */
export const languages = {
  bg: 'Български',
  en: 'English',
  uk: 'Українська',
  de: 'Deutsch',
};

export type Language = keyof typeof languages;

export const languageCodes = Object.keys(languages) as Language[];

export const isLanguage = (code: string): code is Language => Object.hasOwn(languages, code);
