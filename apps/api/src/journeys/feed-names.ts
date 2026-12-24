import { Locale } from '../users/user.dto';
import { spells, toLatin } from './latin-spelling';

/** A name as the feed has it. */
export interface FeedName {
  name: string;
  /** The English from the feed's own table of translations, where it has one. */
  english?: string;
}

/** A name from a feed, ready to show. */
interface Name {
  bulgarian: string;
  latin: string;
}

/**
 * A stop's or a sign's name in the rider's language: Bulgarian letters for
 * Bulgarian and Ukrainian, Latin ones for English and German.
 *
 * Every city writes its names another way:
 * - Varna: "КАТЕДРАЛАТА / ЗА ЖПГ, КК / KATEDRALATA", Bulgarian first, Latin
 *   last, sometimes with a hint about the direction between them.
 * - Burgas: "Банево, Център / Banevo, Tsentar", or only the Bulgarian.
 * - Sofia: "УЛ. 9 - ПО ЖЕЛАНИЕ", with the English in a table of its own, which
 *   comes here as `english`.
 * - Plovdiv: "Прослав - последна", Bulgarian only.
 *
 * Hints and notes are dropped, capitals become ordinary writing, and the Latin
 * name is the feed's own only where that is a translation ("Airport").
 */
export function feedName(feed: FeedName, locale: Locale): string {
  const name = read(feed.name, feed.english);
  return locale === Locale.En || locale === Locale.De ? name.latin : name.bulgarian;
}

const known = new Map<string, Name>();
/** More names than all the feeds have together. */
const MAX_KNOWN = 20_000;

/** Reading a name takes a few dozen steps and a map asks for thousands, so the answers are kept. */
function read(raw: string, english?: string): Name {
  const key = `${raw}\n${english ?? ''}`;
  let name = known.get(key);
  if (!name) {
    name = readName(raw, english);
    if (known.size >= MAX_KNOWN) known.clear();
    known.set(key, name);
  }
  return name;
}

/** Feeds write the Roman numeral with the Ukrainian "І", which doesn't make a name Cyrillic. */
const hasCyrillic = (text: string) =>
  /\p{Script=Cyrillic}/u.test(text.replace(/[\u0406\u0456]/g, ''));

function readName(raw: string, english?: string): Name {
  const parts = raw
    .split('/')
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const first = parts[0];
  if (first === undefined) return { bulgarian: raw.trim(), latin: raw.trim() };

  const bulgarian = tidy(first);
  const own = WHOLE_NAMES[bulgarian] ?? toLatin(bulgarian);
  // The first Latin part: a second one belongs to the hint before it.
  const feeds = parts.slice(1).find((part) => !hasCyrillic(part)) ?? english;
  // In capitals it is only a spelling, and at times of another stop.
  const translated =
    feeds !== undefined &&
    !hasCyrillic(feeds) &&
    !isAllCaps(feeds) &&
    !spells(withoutNotes(feeds), bulgarian);
  return { bulgarian, latin: translated ? toLatin(tidy(feeds)) : own };
}

/** Names worth more than a spelling to someone who doesn't read Bulgarian. */
const WHOLE_NAMES: Record<string, string> = {
  'ЖП гара': 'Railway Station',
  'Централна гара': 'Central Railway Station',
  Автогара: 'Bus Station',
  Летище: 'Airport',
};

function tidy(text: string): string {
  const spaced = withoutNotes(cyrillicThroughout(text))
    // "Прослав 2 -Училище" → "Прослав 2 - Училище".
    .replace(/\s-(?=\p{L})|(?<=\S)-\s/gu, ' - ')
    // "Люлин -5" → "Люлин-5".
    .replace(/(?<=\p{L})\s-(?=\d)/gu, '-')
    // "Кв.Обеля" → "Кв. Обеля", but "Ж.К." and "П. Славейков" stay together.
    .replace(/(\p{L}{2,}\.)(?=[\p{L}\d])/gu, '$1 ')
    .replace(/(\p{L}\.)(?=\p{L}{2,})/gu, '$1 ')
    .replace(/(Ж)\.\s?(К)(\.|(?=\s))\s?/giu, (_, a: string, b: string) => `${a}.${b}. `)
    .replace(/Ж\.?\s?П\.\s?/giu, 'ЖП ')
    .replace(/\s+/g, ' ')
    .trim();
  const written = (isAllCaps(spaced) ? ordinary(spaced) : spaced).replace(/(ж)\.К\./giu, '$1.к.');
  return written.charAt(0).toUpperCase() + written.slice(1);
}

/** Latin letters that look like Cyrillic ones, in the same order. */
const LOOKALIKES = ['ABCEHKMOPTXaceopxy', 'АВСЕНКМОРТХасеорху'] as const;

/** "Шкoлa" typed with a Latin "o" and "a" → "Школа", so search and screen readers know the word. */
function cyrillicThroughout(text: string): string {
  return text.replace(/\p{L}+/gu, (word) =>
    /\p{Script=Cyrillic}/u.test(word)
      ? word.replace(/[A-Za-z]/g, (l) => LOOKALIKES[1][LOOKALIKES[0].indexOf(l)] ?? l)
      : word,
  );
}

/**
 * Notes for the operator or about the stop itself: "- ПО ЖЕЛАНИЕ" (on
 * request), "- ВРЕМЕННА" (temporary), "- последна спирка" (last stop),
 * "ПРИСТИГАЩИ" (arrivals), and the number and letter of a metro stop's exit.
 */
const NOTES =
  /(?:\s*[-–]\s*(?:по желание|временна|последна(?: спирка)?|po zhelanie|vremenna)|\s+(?:-\s*)?(?:пристигащи|заминаващи|pristigashti|zaminavashti)|\s*\((?:\d|[A-HА-З])\))\s*$/iu;

function withoutNotes(text: string): string {
  // One Plovdiv name ends in a stray Braille sign.
  let rest = text.replace(/[\u2800-\u28ff]/g, '').trim();
  for (let next = rest.replace(NOTES, ''); next !== rest; next = rest.replace(NOTES, '')) {
    if (!next.trim()) break;
    rest = next;
  }
  return rest.trim();
}

function isAllCaps(text: string): boolean {
  return text === text.toUpperCase() && text !== text.toLowerCase();
}

/** Abbreviations with a vowel; the ones without are told by that. */
const ABBREVIATIONS = new Set(
  (
    'АД ЕАД ООД ЕООД ОУ НУ СУ СОУ ОДЗ СОП ОЦ УАСГ УНСС НСА ЦСКА НБУ ЛТУ МГУ ВСУ ВТУ ИУ ПУ ВМА ' +
    'МБАЛ УМБАЛ НСБАЛ СБАЛ СБАЛОЗ ИСУЛ НИМ БАН СБА СПИ ТЕЦ ВЕЦ ИЕЦ КАТ ХЕИ ПФОЕ ОПСО АПК ЕАЗ ОМГ НАП ' +
    'ВМИ ВСИ ВУСИ ПИБ АП АГ ЗАГ ПКИ ВАМО ИЛПБ ЦУМ ПГЕЕ РУМ ЗИП ПГХМБТ'
  ).split(' '),
);

/** Never capital inside a name. */
const SMALL = new Set('и на за от по до с в към при под над пред след без из'.split(' '));

/** Short for a kind of place, written small inside a name: "бл. 5 ж.к. Младост". */
const KINDS = new Set('ул бул пл кв бл ж с гр вх в з яз вр сп'.split(' '));

/**
 * Common words for a kind of place. In Bulgarian only the first word and the
 * names in a name take a capital: "Орлов мост", "Централна гара".
 */
const COMMON = new Set(
  (
    'гара автогара автостанция метростанция станция спирка летище терминал депо автобаза мост моста надлез ' +
    'подлез подлеза прелез тунел път пътя шосе улица булевард площад разклон разклона кръстовище обръщач ' +
    'парк градина градинка гора поле поляна ливада езеро язовир река извор чешма чешмата плаж връх местност ' +
    'квартал махала село град център зона край края начало комплекс блок блокове блоковете ' +
    'училище гимназия университет академия институт библиотека читалище градски детска детско ясли ' +
    'болница поликлиника диспансер санаториум аптека поща пощенски клон кметство община съд ' +
    'завод фабрика цех база склад складове комбинат мина печатница сервиз автосервиз бензиностанция ' +
    'магазин пазар хали хипермаркет супермаркет маркет хотел ресторант кино театър музей зала стадион ' +
    'клуб басейн църква храм манастир гробищен гробище гробища хижа вила дом къща блокче кула ' +
    'паметник резиденция вилна промишлена индустриална студентски градче дворец културата спорта ' +
    'желание временна техникум техникумите общежитие общежитието нов нова ново купел'
  ).split(' '),
);

/** "УЛ. ЦАР СИМЕОН" → "Ул. Цар Симеон", "БЛ. 5 Ж.К. МЛАДОСТ-1" → "Бл. 5 ж.к. Младост-1". */
function ordinary(text: string): string {
  return text.replace(/\p{L}+/gu, (word, at: number) => {
    const before = text.slice(0, at);
    const after = text.slice(at + word.length);
    const lower = word.toLowerCase();
    const isFirst = !/[\p{L}\d]/u.test(before);
    const dot = after.startsWith('.');

    // "Мария Луиза II", "ул. Бесарабия (E)".
    if (/^[IVX\u0406]+$/.test(word)) return word;
    // "46-ТО" → "46-то", but "351Б" keeps its letter.
    if (/\d-$/.test(before) && word.length <= 2) return lower;
    if (/\d$/.test(before)) return word;
    // "Д-Р" → "д-р", "К-С" → "к-с".
    if (/(^|[^\p{L}])\p{L}{1,2}-$/u.test(before) && word.length <= 2) return lower;
    const shortened = /^-\p{L}{1,2}(?!\p{L})/u.test(after) && word.length <= 2;
    if (shortened) return isFirst ? capital(word) : lower;

    if (dot) return !isFirst && KINDS.has(lower) ? lower : capital(word);
    // The first word of a name: "ул. Връх Манчо", "Метростанция Стадион Георги Аспарухов".
    if (/(^|[^\p{L}])((ул|бул|пл)\.|метростанция)\s$/iu.test(before) && word.length > 1 && !dot) {
      return ABBREVIATIONS.has(word) ? word : capital(word);
    }
    if (!isFirst && SMALL.has(lower) && /^\s+\S/.test(after)) return lower;
    if (word.length === 1) return word;
    if (ABBREVIATIONS.has(word) || !/[АЕИОУЪЮЯAEIOUY]/.test(word)) return word;
    return !isFirst && COMMON.has(lower) ? lower : capital(word);
  });
}

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
