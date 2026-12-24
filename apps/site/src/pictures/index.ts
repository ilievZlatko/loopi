import getOffBg from './get-off-bg.webp';
import getOffEn from './get-off-en.webp';
import islandBg from './island-bg.webp';
import islandEn from './island-en.webp';
import lockScreenBg from './lock-screen-bg.webp';
import lockScreenEn from './lock-screen-en.webp';
import nowBgDark from './now-bg-dark.webp';
import nowBgLight from './now-bg-light.webp';
import nowEnDark from './now-en-dark.webp';
import nowEnLight from './now-en-light.webp';
import routesBgDark from './routes-bg-dark.webp';
import routesBgLight from './routes-bg-light.webp';
import routesEnDark from './routes-en-dark.webp';
import routesEnLight from './routes-en-light.webp';
import watchBg from './watch-bg.webp';
import watchEn from './watch-en.webp';

import type { Language } from '@/i18n/languages';

const english = {
  now: { light: nowEnLight, dark: nowEnDark },
  routes: { light: routesEnLight, dark: routesEnDark },
  island: islandEn,
  lockScreen: lockScreenEn,
  watch: watchEn,
  getOff: getOffEn,
};

const bulgarian: typeof english = {
  now: { light: nowBgLight, dark: nowBgDark },
  routes: { light: routesBgLight, dark: routesBgDark },
  island: islandBg,
  lockScreen: lockScreenBg,
  watch: watchBg,
  getOff: getOffBg,
};

/** The app's screens, exported from the Figma page "Website". Ukrainian and German don't exist yet. */
export const pictures: Record<Language, typeof english> = {
  bg: bulgarian,
  en: english,
  uk: english,
  de: english,
};
