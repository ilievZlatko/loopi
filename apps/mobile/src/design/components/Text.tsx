import { Text as RNText, type TextProps } from 'react-native';

import { palettes } from '../tokens';

/**
 * The weights, all Inter: light for big titles and numbers (the look of the
 * design), regular for text, medium and semibold for labels and buttons.
 * The old names stay so screens keep their hierarchy: `black` and
 * `extrabold` are the display weights, drawn light.
 */
const weights = {
  light: 'font-inter-light',
  regular: 'font-inter',
  medium: 'font-inter',
  semibold: 'font-inter-medium',
  bold: 'font-inter-semibold',
  extrabold: 'font-inter',
  black: 'font-inter-light',
  /** Only the "loopi" wordmark: Nunito Black. */
  wordmark: 'font-wordmark',
} as const;

export type Weight = keyof typeof weights;

/** The font for a weight, as a class. For text inputs too. */
export function fontFor(weight: Weight): { className: string } {
  return { className: weights[weight] };
}

const colorClasses = new Set(
  Object.keys(palettes.light).map(
    (token) => `text-${token.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
  ),
);

/**
 * The text colour class to add by default: none when the caller gives one.
 * Two colour classes don't follow class order: the one later in the stylesheet
 * wins, so `text-text` could hide `text-ink` or `text-danger`.
 */
export function defaultColorClass(className: string): string {
  const hasColor = className
    .split(/\s+/)
    .some((name) => colorClasses.has(name.replace(/\/\d+$/, '')));
  return hasColor ? '' : 'text-text';
}

/**
 * How far text grows with the phone's text size: up to double, so large
 * text stays readable without breaking the layout at the largest sizes.
 */
export const MAX_FONT_SCALE = 2;

/** Text in Inter; the weight picks the font file. It grows with the phone's text size. */
export function Text({
  weight = 'medium',
  className = '',
  maxFontSizeMultiplier = MAX_FONT_SCALE,
  ...props
}: TextProps & { weight?: Weight; className?: string }) {
  return (
    <RNText
      className={`${fontFor(weight).className} ${defaultColorClass(className)} ${className}`}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      {...props}
    />
  );
}
