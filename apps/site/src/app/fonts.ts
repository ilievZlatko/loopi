import { Manrope, Nunito } from 'next/font/google';

// Next.js serves the fonts itself: a visitor's browser never calls Google.
const manrope = Manrope({
  subsets: ['latin', 'cyrillic', 'cyrillic-ext'],
  variable: '--font-manrope',
});
// Only for the "loopi" wordmark.
const nunito = Nunito({ subsets: ['latin'], weight: '900', variable: '--font-nunito' });

export const fonts = `${manrope.variable} ${nunito.variable}`;
