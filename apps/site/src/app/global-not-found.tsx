import type { Metadata } from 'next';
import Link from 'next/link';

import { Bus } from '@/components/bus';
import { Lights } from '@/components/lights';
import { languageCodes, languages } from '@/i18n/languages';

import { fonts } from './fonts';
import './globals.css';

export const metadata: Metadata = { title: 'Loopi', robots: { index: false, follow: false } };

const messages = {
  bg: 'Тази страница я няма.',
  en: 'This page isn’t here.',
  uk: 'Цієї сторінки немає.',
  de: 'Diese Seite gibt es nicht.',
};

/** The address has no language to go by, so this page speaks all four. */
export default function NotFound() {
  return (
    <html lang="en" className={fonts}>
      <body>
        <main className="relative isolate flex min-h-dvh flex-col items-center justify-center gap-8 px-5 py-12 text-center">
          <Lights
            lights={[
              { color: 'var(--glow-3)', phone: [280, -140, -80], desktop: [440, -80, -160] },
              { color: 'var(--glow-2)', phone: [300, 180, -20], desktop: [520, 900, -120] },
            ]}
          />
          <Bus mood="asleep" className="w-24" />
          <h1 className="text-title">404</h1>
          <ul className="flex flex-col gap-2">
            {languageCodes.map((code) => (
              <li key={code} lang={code}>
                <Link
                  href={`/${code}`}
                  className="text-body inline-flex min-h-11 items-center gap-1 underline-offset-4 hover:underline"
                >
                  {messages[code]} <strong>{languages[code]}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </main>
      </body>
    </html>
  );
}
