import type { Metadata, Viewport } from 'next';

import { getTexts } from '@/i18n';
import { languageCodes } from '@/i18n/languages';

import { fonts } from '../fonts';
import '../globals.css';

/** Every page is made at build time; the build fails if one starts to need a request. */
export const ensureStatic = 'navigation';

export function generateStaticParams() {
  return languageCodes.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTexts();
  return {
    title: { default: t.title, template: '%s · Loopi' },
    description: t.description,
    // Not live yet: the facts in lib/site.ts are open. Remove this when the site goes live.
    robots: { index: false, follow: false },
  };
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8f4fc' },
    { media: '(prefers-color-scheme: dark)', color: '#100c22' },
  ],
};

export default async function RootLayout({ children }: LayoutProps<'/[lang]'>) {
  const { language } = await getTexts();
  return (
    <html lang={language} data-scroll-behavior="smooth" className={fonts}>
      <body>{children}</body>
    </html>
  );
}
