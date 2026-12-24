import { notFound } from 'next/navigation';
import { lang } from 'next/root-params';

import { bg } from './bg';
import { de } from './de';
import { en, type Messages } from './en';
import { isLanguage, type Language } from './languages';
import { uk } from './uk';

const messages: Record<Language, Messages> = { bg, en, uk, de };

/** The language in the page's address, with its texts. Only for Server Components. */
export async function getTexts(): Promise<{ language: Language; t: Messages }> {
  const language = await lang();
  if (!isLanguage(language)) notFound();
  return { language, t: messages[language] };
}
