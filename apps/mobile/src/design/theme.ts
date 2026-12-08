import { useColorScheme } from 'react-native';

import {
  brandGradient,
  glass,
  glassControl,
  glassPill,
  palette,
  shadow,
  type ColorScheme,
} from './tokens';

/** Raw token values for the current light or dark scheme. */
export function useTheme() {
  const scheme: ColorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return {
    scheme,
    dark: scheme === 'dark',
    colors: palette[scheme],
    glass: glass[scheme],
    glassPill: glassPill[scheme],
    glassControl: glassControl[scheme],
    gradient: brandGradient[scheme],
    shadow: shadow[scheme],
  };
}
