/**
 * Loopi's colour tokens (scope, section 7.2): dark, in the spirit of Apple's
 * Activity app: black, dark grey cards, white type and one neon green for
 * actions, selections and the ticket ring. `global.css` holds the same
 * values as CSS variables for NativeWind; a test keeps the two in step.
 * Loopi has one, dark, appearance. Use classes (`bg-surface`,
 * `text-text-muted`) in views and these values only where a class can't go
 * (SVG fills, gradients, icons).
 */
export const palette = {
  primary: '#A6F23A',
  primaryText: '#B4FF3C',
  primarySoft: '#1F2E10',
  lime: '#B4FF3C',
  onLime: '#000000',
  coral: '#FF375F',
  danger: '#FF453A',
  ink: '#000000',
  text: '#FFFFFF',
  textMuted: '#8E8E93',
  bg: '#000000',
  surface: '#1C1C1E',
  field: '#2C2C2E',
  line: '#38383A',
  logo: '#FFFFFF',
} as const;

export type ColorToken = keyof typeof palette;

/** Frosted cards over the map and the brand gradient. */
export const glass = {
  fill: 'rgba(28,28,30,0.90)',
  line: 'rgba(255,255,255,0.08)',
} as const;

/**
 * Fields and round buttons on a glass card: a see-through grey, so the card
 * reads as clear glass.
 */
export const glassControl = 'rgba(118,118,128,0.24)';

/**
 * The floating tab bar: dark grey and see-through over the black, with white icons, the selected one green. The
 * selected tab sits under a clear glass lens; where Liquid Glass isn't
 * available the lens is drawn by hand from `lens`.
 */
export const tabBar = {
  fill: 'rgba(28,28,30,0.92)',
  /** The selected tab: the accent green, as on the map pins. */
  icon: '#A6F23A',
  iconIdle: '#FFFFFF',
  lens: {
    fill: 'rgba(255,255,255,0.12)',
    sheen: ['rgba(255,255,255,0.35)', 'rgba(255,255,255,0.04)'],
    line: 'rgba(255,255,255,0.55)',
  },
} as const;

/**
 * The ticket's countdown ring, in the look of an Apple Activity ring: a
 * green that brightens along the arc, over a faint track of the same green.
 */
export const ring = {
  start: '#78D80F',
  end: '#B4FF3C',
  track: 'rgba(166,242,58,0.22)',
} as const;

/**
 * Line colours: Apple's system colours in their dark-appearance values,
 * with the text that reads on each. A line's own colour from the timetable
 * is matched to the nearest of these by hue (see `lineColor`).
 */
export const lineColors = {
  red: { color: '#FF453A', text: '#FFFFFF' },
  orange: { color: '#FF9F0A', text: '#000000' },
  yellow: { color: '#FFD60A', text: '#000000' },
  green: { color: '#30D158', text: '#000000' },
  mint: { color: '#63E6E2', text: '#000000' },
  teal: { color: '#40CBE0', text: '#000000' },
  cyan: { color: '#64D2FF', text: '#000000' },
  blue: { color: '#0A84FF', text: '#FFFFFF' },
  indigo: { color: '#5E5CE6', text: '#FFFFFF' },
  purple: { color: '#BF5AF2', text: '#FFFFFF' },
  pink: { color: '#FF375F', text: '#FFFFFF' },
  gray: { color: '#98989D', text: '#000000' },
} as const;

/** The brand screens' background, top left to bottom right: a green glow into black. */
export const brandGradient = ['#1F3A0C', '#0A1404', '#000000'] as const;

/** The splash: Apple blue, a little deeper toward the bottom right, under the white bus. */
export const splashGradient = ['#2C95FF', '#0A84FF', '#0064D6'] as const;

export const radius = { field: 18, control: 20, card: 24, sheet: 32 } as const;

/** Neutral and soft; never coloured. */
export const shadow = {
  shadowColor: '#000000',
  shadowOpacity: 0.5,
  shadowRadius: 15,
  shadowOffset: { width: 0, height: 10 },
  elevation: 6,
} as const;

/** A lighter lift for cards on a white surface, such as the routes on the route sheet. */
export const cardShadow = {
  shadowColor: '#000000',
  shadowOpacity: 0.4,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
} as const;

/** Hex to the "r g b" triple a CSS variable holds. */
export function rgbTriple(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}
