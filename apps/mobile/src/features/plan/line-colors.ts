import { lineColors } from '@/design/tokens';

export type LineColorName = keyof typeof lineColors;

/**
 * Hue bands (degrees, upper bound exclusive) for matching a timetable colour
 * to an Apple system colour. Red wraps round from pink.
 */
const bands: [number, LineColorName][] = [
  [12, 'red'],
  [42, 'orange'],
  [65, 'yellow'],
  [150, 'green'],
  [172, 'mint'],
  [188, 'teal'],
  [200, 'cyan'],
  [245, 'blue'],
  [262, 'indigo'],
  [315, 'purple'],
  [345, 'pink'],
  [360, 'red'],
];

/** Hue (0–360) and saturation (0–1) of a `#RRGGBB` or `RRGGBB` colour; undefined if it isn't one. */
function hueAndSaturation(hex: string): { hue: number; saturation: number } | undefined {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return undefined;
  const n = parseInt(m[1]!, 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255) as [
    number,
    number,
    number,
  ];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const saturation = max === 0 ? 0 : delta / max;
  if (delta === 0) return { hue: 0, saturation };
  let hue =
    max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  hue *= 60;
  if (hue < 0) hue += 360;
  return { hue, saturation };
}

/** The Apple system colour nearest a line's timetable colour; grey when it has none or no hue. */
export function lineColorName(feedColor: string | undefined): LineColorName {
  const hs = feedColor ? hueAndSaturation(feedColor) : undefined;
  if (!hs || hs.saturation < 0.15) return 'gray';
  return bands.find(([upTo]) => hs.hue < upTo)?.[1] ?? 'red';
}

/** A line's colour (map and ride bar) and its soft tint (badges, with ink text). */
export function lineColor(feedColor: string | undefined): { color: string; soft: string } {
  return lineColors[lineColorName(feedColor)];
}
