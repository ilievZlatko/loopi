import { Text as RNText, type TextProps } from 'react-native';

import { palette } from '../tokens';

const weights = {
  medium: 'font-nunito',
  semibold: 'font-nunito-semibold',
  bold: 'font-nunito-bold',
  extrabold: 'font-nunito-extrabold',
  black: 'font-nunito-black',
} as const;

export type Weight = keyof typeof weights;

const colorClasses = new Set(
  Object.keys(palette.light).map(
    (token) => `text-${token.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
  ),
);

/**
 * The text colour class to add by default: none when the caller gives one.
 * Two colour classes don't follow class order: the one later in the stylesheet
 * wins, so `text-text` would hide `text-ink` or `text-danger` in dark mode.
 */
export function defaultColorClass(className: string): string {
  const hasColor = className
    .split(/\s+/)
    .some((name) => colorClasses.has(name.replace(/\/\d+$/, '')));
  return hasColor ? '' : 'text-text';
}

/** Text in Nunito. The weight picks the font file, so it renders the same everywhere. */
export function Text({
  weight = 'medium',
  className = '',
  ...props
}: TextProps & { weight?: Weight; className?: string }) {
  return (
    <RNText
      className={`${weights[weight]} ${defaultColorClass(className)} ${className}`}
      {...props}
    />
  );
}
