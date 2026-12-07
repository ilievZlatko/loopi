import { Text as RNText, type TextProps } from 'react-native';

const weights = {
  medium: 'font-nunito',
  semibold: 'font-nunito-semibold',
  bold: 'font-nunito-bold',
  extrabold: 'font-nunito-extrabold',
  black: 'font-nunito-black',
} as const;

export type Weight = keyof typeof weights;

/** Text in Nunito. The weight picks the font file, so it renders the same everywhere. */
export function Text({
  weight = 'medium',
  className = '',
  ...props
}: TextProps & { weight?: Weight; className?: string }) {
  return <RNText className={`${weights[weight]} text-text ${className}`} {...props} />;
}
