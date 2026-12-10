/**
 * The app's languages and how each one formats dates, times and prices.
 * The API speaks English and Bulgarian only: Ukrainian riders get the
 * Cyrillic names of places and stops, German riders the Latin ones.
 */
export const languages = ['bg', 'en', 'uk', 'de'] as const;
export type Language = (typeof languages)[number];

export const isLanguage = (value: unknown): value is Language =>
  typeof value === 'string' && (languages as readonly string[]).includes(value);

/** Each language's own name, for the language picker. */
export const languageNames: Record<Language, string> = {
  bg: 'Български',
  en: 'English',
  uk: 'Українська',
  de: 'Deutsch',
};

const intl: Record<Language, string> = { bg: 'bg-BG', en: 'en-GB', uk: 'uk-UA', de: 'de-DE' };

/** The `Intl` locale for a language: dates, times and numbers. Unknown ones read as English. */
export const intlLocale = (language: string): string =>
  isLanguage(language) ? intl[language] : intl.en;

/** The language to ask the API for: Bulgarian for Cyrillic readers, English otherwise. */
export const apiLocale = (language: string): 'bg' | 'en' =>
  language === 'bg' || language === 'uk' ? 'bg' : 'en';

/** Whether place names should be Cyrillic. */
export const readsCyrillic = (language: string): boolean => apiLocale(language) === 'bg';
