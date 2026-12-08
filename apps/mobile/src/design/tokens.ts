/**
 * Loopi's colour tokens, from the Figma variables (scope, section 7.2).
 * `global.css` holds the same values as CSS variables for NativeWind; a test
 * keeps the two in step. Use classes (`bg-surface`, `text-muted`) in views
 * and these values only where a class can't go (SVG fills, gradients, icons).
 */
export const palette = {
  light: {
    primary: '#B6E08E',
    primaryText: '#41701C',
    primarySoft: '#EBF6E0',
    lime: '#D3EFB6',
    coral: '#FFB59E',
    danger: '#C2362B',
    ink: '#1E211D',
    text: '#1E211D',
    textMuted: '#666B63',
    bg: '#F5F7F2',
    surface: '#FFFFFF',
    field: '#F1F3EE',
    line: '#E4E7E0',
    logo: '#1E211D',
  },
  dark: {
    primary: '#B6E08E',
    primaryText: '#CFEBB2',
    primarySoft: '#212E1A',
    lime: '#D3EFB6',
    coral: '#FFB59E',
    danger: '#FF8A7A',
    ink: '#1E211D',
    text: '#F1F3EE',
    textMuted: '#A7ADA3',
    bg: '#121411',
    surface: '#1C1F1B',
    field: '#262A24',
    line: '#2C302A',
    logo: '#EEF1EA',
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ColorToken = keyof (typeof palette)['light'];

/** Frosted cards over the map and the brand gradient. */
export const glass = {
  light: { fill: 'rgba(255,255,255,0.90)', line: 'rgba(255,255,255,0.90)' },
  dark: { fill: 'rgba(30,33,29,0.88)', line: 'rgba(255,255,255,0.08)' },
} as const;

/**
 * Fields and round buttons on a glass card: a neutral see-through grey, so
 * the card reads as clear glass like the tab bar, with no green tint.
 */
export const glassControl = {
  light: 'rgba(120,120,128,0.12)',
  dark: 'rgba(120,120,128,0.24)',
} as const;

/**
 * The tab bar's selection pill as lime glass: a gradient from a light sheen
 * at the top into see-through lime, a bright rim and a soft green glow.
 */
export const glassPill = {
  light: {
    fill: ['rgba(236,248,224,0.95)', 'rgba(182,224,142,0.88)', 'rgba(160,212,112,0.92)'],
    line: 'rgba(255,255,255,0.85)',
    glow: '#7AB34A',
  },
  dark: {
    fill: ['rgba(214,240,188,0.95)', 'rgba(182,224,142,0.85)', 'rgba(140,196,96,0.9)'],
    line: 'rgba(255,255,255,0.35)',
    glow: '#B6E08E',
  },
} as const;

/** The brand screens' background, top left to bottom right. */
export const brandGradient = {
  light: ['#DFF3CA', '#B6E08E', '#7AB34A'],
  dark: ['#2C471E', '#1A2B11', '#0E170A'],
} as const;

export const radius = { field: 18, control: 20, card: 24, sheet: 32 } as const;

/** Neutral and soft; never coloured. */
export const shadow = {
  light: {
    shadowColor: '#141A0F',
    shadowOpacity: 0.14,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  dark: {
    shadowColor: '#000000',
    shadowOpacity: 0.4,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
} as const;

/** Hex to the "r g b" triple a CSS variable holds. */
export function rgbTriple(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}
