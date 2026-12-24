const ENTITIES: Record<string, string> = {
  amp: '&',
  apos: "'",
  bdquo: '„',
  gt: '>',
  laquo: '«',
  ldquo: '“',
  lt: '<',
  mdash: '—',
  nbsp: ' ',
  ndash: '–',
  quot: '"',
  raquo: '»',
  rdquo: '”',
};

/**
 * A notice written as HTML, as plain text: a line for each paragraph, a bullet
 * for each item of a list. Show the answer as text, never as HTML.
 */
export function plainText(html: string): string {
  const lines = html
    // The source's own line breaks mean nothing in HTML.
    .replace(/\s+/g, ' ')
    .replace(/<li\b[^>]*>/gi, '\n•')
    .replace(/<\/?(p|div|br|ul|ol|li|h[1-6]|tr|table)\b[^>]*>/gi, '\n')
    .replace(/<\/?[a-z!][^>]*>/gi, '')
    .replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{1,10});/gi, decodeEntity)
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line !== '');

  const shown: string[] = [];
  let bullet = false;
  for (const line of lines) {
    // Some lists are typed by hand with a dot, and some items hold a paragraph.
    const text = line.replace(/^[•·]\s*/, '');
    bullet ||= text !== line;
    if (text === '') continue;
    shown.push(bullet ? `• ${text}` : text);
    bullet = false;
  }
  return shown.join('\n');
}

function decodeEntity(whole: string, name: string): string {
  if (!name.startsWith('#')) return ENTITIES[name.toLowerCase()] ?? whole;
  const hex = name[1]!.toLowerCase() === 'x';
  const code = Number.parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10);
  const character = code >= 32 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff);
  return character ? String.fromCodePoint(code) : ' ';
}
