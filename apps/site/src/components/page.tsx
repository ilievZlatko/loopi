import { CheckIcon } from '@phosphor-icons/react/ssr';
import Link from 'next/link';

import { LanguageMenu } from '@/components/language-menu';
import { RevealOnScroll } from '@/components/reveal-on-scroll';
import { getTexts } from '@/i18n';
import { languageCodes, languages } from '@/i18n/languages';

/** The page's address after the language. */
export type Path = '' | '/support' | '/privacy';

export const container = 'mx-auto w-full max-w-310 px-5';

const wordmark =
  'font-wordmark inline-flex min-h-11 items-center text-[2.125rem] leading-none tracking-[-0.03em] lg:text-[2.5rem]';
const navLink =
  'inline-flex min-h-11 items-center text-body font-semibold underline-offset-6 hover:underline aria-[current]:underline';

/** The header, the content and the footer, the same on every page. */
export async function Page({ path, children }: { path: Path; children: React.ReactNode }) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip">
      <Header path={path} />
      <RevealOnScroll>{children}</RevealOnScroll>
      <Footer path={path} />
    </div>
  );
}

async function Header({ path }: { path: Path }) {
  const { language, t } = await getTexts();
  const home = `/${language}`;

  return (
    <header>
      <a
        href="#content"
        className="bg-primary text-primary-foreground text-small absolute top-4 left-5 z-50 rounded-full px-5 py-3 font-semibold not-focus:sr-only"
      >
        {t.skip}
      </a>
      <nav
        aria-label={t.nav.label}
        className={`${container} flex min-h-18 flex-wrap items-center justify-between gap-x-4 lg:min-h-24`}
      >
        <Link href={home} aria-label={t.nav.home} className={wordmark}>
          loopi
        </Link>
        <div className="flex flex-wrap items-center gap-x-4 lg:gap-x-9">
          <Link href={`${home}#how-it-works`} className={`${navLink} max-lg:hidden`}>
            {t.nav.howItWorks}
          </Link>
          <Link href={`${home}#cities`} className={`${navLink} max-lg:hidden`}>
            {t.nav.cities}
          </Link>
          <Link
            href={`${home}/support`}
            aria-current={path === '/support' ? 'page' : undefined}
            className={navLink}
          >
            {t.nav.support}
          </Link>
          <LanguageMenu language={language} path={path} label={t.nav.language} />
        </div>
      </nav>
    </header>
  );
}

async function Footer({ path }: { path: Path }) {
  const { language, t } = await getTexts();

  return (
    <footer className={`${container} flex flex-col gap-7 pb-10 lg:gap-10 lg:pb-14`}>
      <div className="flex flex-col gap-7 border-t pt-9 lg:flex-row lg:items-center lg:justify-between lg:pt-12">
        <div>
          <p className={wordmark}>loopi</p>
          <p lang="en" className="text-body text-muted-foreground">
            {t.slogan}
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-7 lg:gap-x-9">
          <li>
            <Link
              href={`/${language}/support`}
              aria-current={path === '/support' ? 'page' : undefined}
              className={navLink}
            >
              {t.nav.support}
            </Link>
          </li>
          <li>
            <Link
              href={`/${language}/privacy`}
              aria-current={path === '/privacy' ? 'page' : undefined}
              className={navLink}
            >
              {t.nav.privacy}
            </Link>
          </li>
        </ul>
      </div>
      <nav aria-label={t.nav.language}>
        <ul className="flex flex-wrap gap-x-5 lg:gap-x-6">
          {languageCodes.map((code) => (
            <li key={code}>
              <a
                href={`/${code}${path}`}
                hrefLang={code}
                lang={code}
                aria-current={code === language ? 'page' : undefined}
                className="text-small inline-flex min-h-11 items-center gap-1.5 font-medium underline-offset-4 hover:underline aria-[current]:font-bold"
              >
                {code === language && <CheckIcon weight="bold" aria-hidden className="size-4" />}
                {languages[code]}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="text-small text-muted-foreground max-w-205 font-medium">
        <p>{t.footer.independent}</p>
        <p>{t.footer.trademarks}</p>
      </div>
    </footer>
  );
}
