import {
  brandGradient,
  splashGradient,
  cardShadow,
  glass,
  glassControl,
  palette,
  ring,
  shadow,
  tabBar,
} from './tokens';

const theme = {
  colors: palette,
  glass,
  glassControl,
  tabBar,
  ring,
  gradient: brandGradient,
  splashGradient,
  shadow,
  cardShadow,
} as const;

/**
 * Raw token values, for where a class can't go. Loopi is light only, so these
 * never change; the hook keeps one way to reach them.
 */
export function useTheme() {
  return theme;
}
