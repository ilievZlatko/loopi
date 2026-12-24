import type { Metadata, Viewport } from 'next';
import { Manrope, Nunito } from 'next/font/google';

import './globals.css';

// Next.js serves the fonts itself: a visitor's browser never calls Google.
const manrope = Manrope({
  subsets: ['latin', 'cyrillic', 'cyrillic-ext'],
  variable: '--font-manrope',
});
// Only for the "loopi" wordmark.
const nunito = Nunito({ subsets: ['latin'], weight: '900', variable: '--font-nunito' });

export const metadata: Metadata = {
  title: 'Loopi',
  description: 'Live public transport for Sofia, Plovdiv, Varna and Burgas.',
  // Only a placeholder so far. Remove this when the real site goes live.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbeff3' },
    { media: '(prefers-color-scheme: dark)', color: '#0f0b1f' },
  ],
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${manrope.variable} ${nunito.variable}`}>
      <body>{children}</body>
    </html>
  );
}
