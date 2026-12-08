import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

import { type Theme, themes } from './tokens';

/** True under the brand background, where everything takes the brand theme. */
export const OnBrandContext = createContext(false);

/**
 * Raw token values for where a class can't go: the brand theme on the brand
 * screens, else the device's appearance (light or dark). Classes follow
 * by themselves.
 */
export function useTheme(): Theme {
  const onBrand = useContext(OnBrandContext);
  const scheme = useColorScheme();
  if (onBrand) return themes.brand;
  return scheme === 'dark' ? themes.dark : themes.light;
}
