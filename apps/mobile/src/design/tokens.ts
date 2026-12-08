/**
 * Loopi's colour tokens, from the Figma variables (scope, section 7.2).
 * `global.css` holds the same values as CSS variables for NativeWind; a test
 * keeps the two in step. Loopi has one, light, appearance. Use classes
 * (`bg-surface`, `text-muted`) in views and these values only where a class
 * can't go (SVG fills, gradients, icons).
 */
export const palette = {
  primary: '#2457F5',
  primaryText: '#2457F5',
  primarySoft: '#E6EDFE',
  lime: '#C8F560',
  onLime: '#152238',
  coral: '#FFB59E',
  danger: '#C2362B',
  ink: '#FFFFFF',
  text: '#152238',
  textMuted: '#5B6478',
  bg: '#F4F6FA',
  surface: '#FFFFFF',
  field: '#EEF1F6',
  line: '#E1E6EE',
  logo: '#FFFFFF',
} as const;

export type ColorToken = keyof typeof palette;

/** Frosted cards over the map and the brand gradient. */
export const glass = {
  fill: 'rgba(255,255,255,0.90)',
  line: 'rgba(255,255,255,0.90)',
} as const;

/**
 * Fields and round buttons on a glass card: a see-through grey, so the card
 * reads as clear glass.
 */
export const glassControl = 'rgba(120,120,128,0.12)';

/**
 * The floating tab bar: near-black and see-through, with white icons. The
 * selected tab sits under a clear glass lens; where Liquid Glass isn't
 * available the lens is drawn by hand from `lens`.
 */
export const tabBar = {
  fill: 'rgba(10,11,14,0.86)',
  icon: '#FFFFFF',
  iconIdle: 'rgba(255,255,255,0.5)',
  lens: {
    fill: 'rgba(255,255,255,0.12)',
    sheen: ['rgba(255,255,255,0.35)', 'rgba(255,255,255,0.04)'],
    line: 'rgba(255,255,255,0.55)',
  },
} as const;

/** The brand screens' background, top left to bottom right. */
export const brandGradient = ['#5A82FF', '#2457F5', '#1538C2'] as const;

export const radius = { field: 18, control: 20, card: 24, sheet: 32 } as const;

/** Neutral and soft; never coloured. */
export const shadow = {
  shadowColor: '#152238',
  shadowOpacity: 0.14,
  shadowRadius: 15,
  shadowOffset: { width: 0, height: 10 },
  elevation: 6,
} as const;

/** A lighter lift for cards on a white surface, such as the routes on the route sheet. */
export const cardShadow = {
  shadowColor: '#152238',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
} as const;

/** Hex to the "r g b" triple a CSS variable holds. */
export function rgbTriple(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}
