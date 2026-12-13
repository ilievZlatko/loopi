/**
 * Loopi's colour tokens (scope, section 7.2), in a light and a dark
 * appearance: off-white screens and white cards (near-black and dark grey
 * in dark), near-black type, a soft lavender for the brand (selected chips,
 * badges, the countdown ring), chartreuse only as a faint glow on the brand
 * screens, and black call-to-action bars (white in dark).
 *
 * `global.css` holds the same values as CSS variables for NativeWind, the
 * dark ones under `prefers-color-scheme: dark`; a test keeps them in step.
 * Use classes (`bg-surface`, `text-text-muted`) in views and `useTheme()`
 * only where a class can't go (SVG fills, gradients, icons).
 */
const light = {
  primary: '#B4ABF0',
  primaryText: '#5A4EC2',
  primarySoft: '#ECE9FC',
  accent: '#E0EF4B',
  onAccent: '#111111',
  cta: '#111111',
  onCta: '#FFFFFF',
  coral: '#F2654F',
  danger: '#D93A2F',
  ink: '#111111',
  text: '#111111',
  textMuted: '#66666C',
  bg: '#E9E9E4',
  surface: '#FFFFFF',
  field: '#EEEEEA',
  line: '#DADAD4',
  logo: '#111111',
} as const;

type Palette = { [K in keyof typeof light]: string };

const dark: Palette = {
  primary: '#B4ABF0',
  primaryText: '#CFC8FA',
  primarySoft: '#26233A',
  accent: '#E0EF4B',
  onAccent: '#111111',
  cta: '#F4F4F2',
  onCta: '#111111',
  coral: '#FF7A69',
  danger: '#FF5A4F',
  ink: '#111111',
  text: '#F4F4F2',
  textMuted: '#9C9CA3',
  bg: '#0E0E10',
  surface: '#1A1A1D',
  field: '#242427',
  line: '#2A2A2E',
  logo: '#F4F4F2',
};

/**
 * The brand screens (splash, sign in, create account): white type on a misty
 * blue-grey background, the same in both appearances.
 */
const brand: Palette = {
  ...dark,
  primaryText: '#E4E0FC',
  cta: '#111111',
  onCta: '#FFFFFF',
  text: '#FFFFFF',
  textMuted: '#E1E3EC',
  field: '#FFFFFF',
  line: '#C9CCDA',
  logo: '#FFFFFF',
};

export const palettes = { light: light as Palette, dark, brand } as const;
export type Scheme = keyof typeof palettes;
export type ColorToken = keyof Palette;

/** Everything a scheme needs where a class can't go. */
function extras(scheme: Scheme) {
  const isDark = scheme !== 'light';
  const isBrand = scheme === 'brand';
  const colors = palettes[scheme];
  return {
    /** Frosted cards over the map. */
    glass: isBrand
      ? { fill: 'rgba(255,255,255,0.14)', line: 'rgba(255,255,255,0.32)' }
      : {
          fill: isDark ? 'rgba(26,26,29,0.90)' : 'rgba(255,255,255,0.90)',
          line: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.95)',
        },
    /**
     * Sheets, in the look of the stop sheet: glass at 90% (88% in dark) with a
     * thin light rim, so what is behind shows faintly through.
     */
    sheet: isDark
      ? { fill: 'rgba(26,26,29,0.88)', line: 'rgba(255,255,255,0.08)' }
      : { fill: 'rgba(255,255,255,0.90)', line: 'rgba(255,255,255,0.90)' },
    /** Fields and round buttons on a glass card. */
    glassControl: isBrand
      ? 'rgba(255,255,255,0.16)'
      : isDark
        ? 'rgba(118,118,128,0.24)'
        : 'rgba(17,17,17,0.06)',
    /**
     * The floating tab bar: a white pill (dark grey in dark), the selected
     * tab in a solid call-to-action pill.
     */
    /**
     * The floating tab bar: frosted glass. `fill` tints the blur (and is all
     * there is where the platform doesn't blur), `line` is its thin rim.
     */
    tabBar: {
      fill: isDark ? 'rgba(26,26,29,0.66)' : 'rgba(255,255,255,0.66)',
      /** On Android, where the glass has nothing to blur: solid card colour, so what's behind can't show through. */
      solidFill: isDark ? '#1A1A1D' : '#FFFFFF',
      line: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.9)',
      blur: (isDark ? 'dark' : 'light') as 'dark' | 'light',
      selected: colors.cta,
      icon: colors.onCta,
      iconIdle: colors.text,
    },
    /** The ticket's countdown ring: the line palette's red (lineColors.pink), brightening along the arc. */
    ring: {
      start: '#E0244A',
      end: '#FF375F',
      track: isDark ? 'rgba(255,55,95,0.24)' : 'rgba(255,55,95,0.18)',
    },
    shadow: {
      shadowColor: '#000000',
      shadowOpacity: isBrand ? 0.12 : isDark ? 0.5 : 0.12,
      shadowRadius: isDark ? 15 : 16,
      shadowOffset: { width: 0, height: 8 },
      elevation: 6,
    },
    /** A compact lift close to the page, like paper on a table: tickets and tab switches. */
    paperShadow: {
      shadowColor: '#000000',
      shadowOpacity: isDark ? 0.6 : 0.18,
      shadowRadius: 5,
      shadowOffset: { width: 0, height: 2 },
      elevation: 3,
    },
    /** A lighter lift for cards on a surface, such as the routes on the route sheet. */
    cardShadow: {
      shadowColor: '#000000',
      shadowOpacity: isDark ? 0.4 : 0.1,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 3,
    },
  };
}

export const themes = {
  light: { scheme: 'light' as Scheme, colors: palettes.light, ...extras('light') },
  dark: { scheme: 'dark' as Scheme, colors: palettes.dark, ...extras('dark') },
  brand: { scheme: 'brand' as Scheme, colors: palettes.brand, ...extras('brand') },
};

/**
 * The brand screens' background: misty blue-grey from top to bottom, with a
 * lavender glow on the right and a faint chartreuse one on the left. Dark
 * mode takes a deeper, night-time version of the same.
 */
export const brandBackgrounds = {
  light: {
    gradient: ['#B4B7CB', '#9C9FBA', '#6C7090', '#3D4259'] as const,
    locations: [0, 0.35, 0.72, 1] as const,
    glows: [
      { color: '#B9B0F2', opacity: 0.75, cx: 0.92, cy: 0.42, r: 0.55 },
      { color: '#E0EF4B', opacity: 0.32, cx: 0.02, cy: 0.56, r: 0.38 },
    ],
    /** The faint street pattern over it. */
    pattern: '#FFFFFF',
  },
  dark: {
    gradient: ['#3A3D52', '#2A2C3D', '#1A1B26', '#0E0E14'] as const,
    locations: [0, 0.35, 0.72, 1] as const,
    glows: [
      { color: '#8F84E0', opacity: 0.4, cx: 0.92, cy: 0.42, r: 0.55 },
      { color: '#E0EF4B', opacity: 0.12, cx: 0.02, cy: 0.56, r: 0.38 },
    ],
    pattern: '#FFFFFF',
  },
} as const;

/**
 * The Tickets tab: a plain light grey page under the paper tickets in light mode,
 * and in dark a lifted paper with a faint rim, so the tickets never blend
 * into the page.
 */
export const ticketsPage = {
  light: { bg: '#E8E8E8', paper: '#FFFFFF', rim: 'rgba(0,0,0,0)' },
  dark: { bg: '#0E0E10', paper: '#27272C', rim: 'rgba(255,255,255,0.10)' },
} as const;

export type Theme = (typeof themes)['light'];

/**
 * Line colours: Apple's system colours for the route on the map and the ride
 * bar, and a soft tint of each (22% of the colour on white) for line badges,
 * which always carry ink text. A line's own colour from the timetable is
 * matched to the nearest of these by hue (see `lineColor`).
 */
export const lineColors = {
  red: { color: '#FF453A', soft: '#FFD6D4' },
  orange: { color: '#FF9F0A', soft: '#FFEAC9' },
  yellow: { color: '#FFD60A', soft: '#FFF6C9' },
  green: { color: '#30D158', soft: '#D1F5DA' },
  mint: { color: '#63E6E2', soft: '#DDFAF9' },
  teal: { color: '#40CBE0', soft: '#D5F4F8' },
  cyan: { color: '#64D2FF', soft: '#DDF5FF' },
  blue: { color: '#0A84FF', soft: '#C9E4FF' },
  indigo: { color: '#5E5CE6', soft: '#DCDBFA' },
  purple: { color: '#BF5AF2', soft: '#F1DBFC' },
  pink: { color: '#FF375F', soft: '#FFD3DC' },
  gray: { color: '#98989D', soft: '#E8E8E9' },
} as const;

export const radius = { tile: 12, inner: 16, field: 18, control: 20, card: 28, sheet: 32 } as const;

/**
 * Spacing on a 4-point grid. Classes use Tailwind's scale (`p-4` is 16);
 * these are for styles where a class can't go, such as `gap` in a style.
 */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Hex to the "r g b" triple a CSS variable holds. */
export function rgbTriple(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}
