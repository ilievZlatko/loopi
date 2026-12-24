import type { Metadata } from 'next';

import { languageCodes, type Language } from '@/i18n/languages';

/** Tells search engines where the same page is in the other languages. */
export function alternates(language: Language, path: string): Metadata['alternates'] {
  return {
    canonical: `/${language}${path}`,
    languages: Object.fromEntries(languageCodes.map((code) => [code, `/${code}${path}`])),
  };
}
