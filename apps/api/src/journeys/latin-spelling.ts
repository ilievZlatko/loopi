/**
 * Bulgarian in Latin letters, by the rules of the Transliteration Act: the
 * spelling on street and road signs. The Ukrainian "І" is here because feeds
 * use it for the Roman numeral.
 */
const LETTERS: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sht',
  ъ: 'a',
  ь: 'y',
  ю: 'yu',
  я: 'ya',
  і: 'i',
  ѝ: 'i',
};

/** "Ж.к. Младост" → "Zh.k. Mladost", "София" → "Sofia", "ЖП" → "ZHP". */
export function toLatin(text: string): string {
  return text.replace(/[\p{Script=Cyrillic}]+/gu, (word) => {
    if (word === 'България') return 'Bulgaria';
    const capitals = word.length > 1 && word === word.toUpperCase();
    // "-ия" at the end of a word is "-ia".
    const spelled = word.replace(/ия$/, 'иа').replace(/ИЯ$/, 'ИА');
    return [...spelled]
      .map((letter) => {
        const lower = letter.toLowerCase();
        const latin = LETTERS[lower] ?? letter;
        if (letter === lower) return latin;
        return capitals ? latin.toUpperCase() : latin.charAt(0).toUpperCase() + latin.slice(1);
      })
      .join('');
  });
}

/**
 * Whether a feed's Latin name only spells the Bulgarian one, however oddly
 * ("OVTCHA KUPEL" for "Овча купел"), or a part of it ("BLOKOVETE" for
 * "Блоковете Каменар"), instead of translating it ("Airport"). In a short
 * name one letter can be the point ("Serdica"), in a longer one it is a slip.
 */
export function spells(latin: string, bulgarian: string): boolean {
  const a = sounds(latin);
  const b = sounds(toLatin(bulgarian));
  if (a.length > 2 && b.length > 2 && (a.includes(b) || b.includes(a))) return true;
  return distance(a, b) <= Math.floor(Math.max(a.length, b.length) * 0.1);
}

/** A rough form in which different spellings of one name come out alike. */
function sounds(text: string): string {
  return toLatin(text)
    .toLowerCase()
    .replace(/tch/g, 'ch')
    .replace(/sch|sht/g, 'sh')
    .replace(/[yj]/g, 'i')
    .replace(/x/g, 'ks')
    .replace(/[^a-z0-9]/g, '')
    .replace(/(.)\1+/g, '$1');
}

/** Letters to add, drop or change to turn one text into the other. */
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const change = row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1);
      next.push(Math.min(change, row[j]! + 1, next[j - 1]! + 1));
    }
    row = next;
  }
  return row[b.length]!;
}
