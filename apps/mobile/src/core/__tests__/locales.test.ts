import bg from '../../../locales/bg.json';
import de from '../../../locales/de.json';
import en from '../../../locales/en.json';
import uk from '../../../locales/uk.json';
import { apiLocale, intlLocale, languages, readsCyrillic } from '../locale';

const files = { en, bg, uk, de } as const;
const pluralSuffix = /_(zero|one|two|few|many|other)$/;

/** Every leaf key with its text, `a.b.c`. */
const leaves = (o: object, prefix = ''): [string, string][] =>
  Object.entries(o).flatMap(([k, v]) =>
    typeof v === 'object'
      ? leaves(v as object, `${prefix}${k}.`)
      : [[`${prefix}${k}`, v as string]],
  );
const base = (key: string) => key.replace(pluralSuffix, '');
const placeholders = (text: string) =>
  [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]!).sort();

describe('the language files', () => {
  const english = new Map<string, Set<string>>();
  for (const [key, text] of leaves(en)) {
    const vars = english.get(base(key)) ?? new Set<string>();
    placeholders(text).forEach((v) => vars.add(v));
    english.set(base(key), vars);
  }

  it.each(languages)('%s has every string and no extra ones', (language) => {
    const keys = new Set(leaves(files[language]).map(([key]) => base(key)));
    expect([...keys].sort()).toEqual([...english.keys()].sort());
  });

  it.each(languages)('%s has every plural form its grammar needs', (language) => {
    const needed = new Intl.PluralRules(intlLocale(language)).resolvedOptions().pluralCategories;
    const all = new Set(leaves(files[language]).map(([key]) => key));
    const plurals = new Set([...all].filter((k) => pluralSuffix.test(k)).map(base));
    for (const key of plurals) {
      for (const form of needed) expect(all).toContain(`${key}_${form}`);
    }
  });

  it.each(languages)('%s only uses the placeholders English has', (language) => {
    const unknown = leaves(files[language]).flatMap(([key, text]) =>
      placeholders(text)
        .filter((name) => !english.get(base(key))?.has(name))
        .map((name) => `${key}: {{${name}}}`),
    );
    expect(unknown).toEqual([]);
  });
});

describe('language helpers', () => {
  it('formats in each language and asks the API for Cyrillic or Latin names', () => {
    expect(intlLocale('uk')).toBe('uk-UA');
    expect(intlLocale('fr')).toBe('en-GB');
    expect(apiLocale('uk')).toBe('bg');
    expect(apiLocale('de')).toBe('en');
    expect(readsCyrillic('bg')).toBe(true);
    expect(readsCyrillic('de')).toBe(false);
  });
});
