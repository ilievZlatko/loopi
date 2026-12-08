import { Platform, Text as RNText, type TextProps, type TextStyle } from 'react-native';

import { palette } from '../tokens';

const weights = {
  medium: 'font-nunito',
  semibold: 'font-nunito-semibold',
  bold: 'font-nunito-bold',
  extrabold: 'font-nunito-extrabold',
  black: 'font-nunito-black',
} as const;

export type Weight = keyof typeof weights;

/**
 * On iOS, Apple's own type, as in the Activity app: SF Pro for text and SF Pro
 * Rounded for the heaviest weights (titles, big numbers, the wordmark). Both
 * come with the system, so nothing is bundled. Android keeps Nunito: Apple's
 * fonts may only be used on Apple's platforms.
 */
const appleFonts: Record<Weight, TextStyle> = {
  medium: { fontFamily: 'system-ui', fontWeight: '500' },
  semibold: { fontFamily: 'system-ui', fontWeight: '600' },
  bold: { fontFamily: 'system-ui', fontWeight: '700' },
  extrabold: { fontFamily: 'ui-rounded', fontWeight: '800' },
  black: { fontFamily: 'ui-rounded', fontWeight: '900' },
};

const useAppleFonts = Platform.OS === 'ios';

/** The font for a weight: a style on iOS, a class elsewhere. For text inputs too. */
export function fontFor(weight: Weight): { className: string; style?: TextStyle } {
  return useAppleFonts
    ? { className: '', style: appleFonts[weight] }
    : { className: weights[weight] };
}

const colorClasses = new Set(
  Object.keys(palette).map(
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

/** Text in Apple's fonts on iOS and Nunito elsewhere; the weight picks the font. */
export function Text({
  weight = 'medium',
  className = '',
  style,
  ...props
}: TextProps & { weight?: Weight; className?: string }) {
  const font = fontFor(weight);
  return (
    <RNText
      className={`${font.className} ${defaultColorClass(className)} ${className}`}
      style={font.style ? [font.style, style] : style}
      {...props}
    />
  );
}
