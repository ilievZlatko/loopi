import type { Locale } from '../users/user.dto';

/**
 * Names in the Varna feed come in capitals, Bulgarian first and Latin last,
 * sometimes with a direction hint between them:
 * "КАТЕДРАЛАТА / ЗА ЖПГ, КК / KATEDRALATA". Headsigns use the same order in
 * normal case: "ЖП Гара - Елпром / Railway Station - Elprom".
 *
 * Returns the name in the rider's language, tidied. The hint is dropped: a
 * journey already says which way the bus goes.
 */
export function feedName(raw: string, locale: Locale): string {
  const parts = raw
    .split('/')
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const bulgarian = parts[0];
  const last = parts[parts.length - 1];
  if (bulgarian === undefined || last === undefined) return raw.trim();

  const latin = parts.length > 1 && !/[А-Яа-я]/.test(last) ? last : undefined;
  const name = locale === 'en' && latin ? latin : bulgarian;
  return isAllCaps(name) ? titleCase(name) : name;
}

function isAllCaps(text: string): boolean {
  return text === text.toUpperCase() && text !== text.toLowerCase();
}

/**
 * "ЦЕНТРАЛНА ПОЩА" → "Централна Поща". Short words without a full stop stay
 * as they are, since they're usually abbreviations ("ВСУ", "КАТ", "МОЛ").
 */
function titleCase(text: string): string {
  return text
    .split(' ')
    .map((word) => {
      const letters = word.replace(/[^\p{L}]/gu, '');
      if (letters.length <= 3 && !word.endsWith('.')) return word;
      return word
        .toLowerCase()
        .replace(
          /(^|[-(])(\p{L})/gu,
          (_, before: string, letter: string) => before + letter.toUpperCase(),
        );
    })
    .join(' ');
}
