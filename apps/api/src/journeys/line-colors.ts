/**
 * For a line whose feed has no colour: all of Plovdiv's and a few in Burgas.
 * One neutral tone for every kind of vehicle, because an icon and a word tell
 * those apart, not a colour. It shows on Aura's light and dark backgrounds.
 */
const NEUTRAL = '#6B6485';
const WHITE = '#FFFFFF';
/** Aura's `text.ink` in the light theme (design/tokens.json). */
const INK = '#1F1B33';

/**
 * A line's colour and the text on it, from the feed's colour (GTFS writes it
 * without the #). The feed's own text colour isn't used: Sofia's white on the
 * trams' orange is too weak to read.
 */
export function lineColors(feed: string | undefined): { color: string; text_color: string } {
  const color = feed && /^[0-9a-f]{6}$/i.test(feed) ? `#${feed.toUpperCase()}` : NEUTRAL;
  return { color, text_color: readableTextOn(color) };
}

/** Ink or white, whichever reads better on the colour. */
export function readableTextOn(color: string): string {
  return contrast(WHITE, color) >= contrast(INK, color) ? WHITE : INK;
}

/** WCAG contrast between two colours, 1 to 21. */
export function contrast(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
