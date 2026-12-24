'use client';

import { CaretDownIcon, GlobeIcon } from '@phosphor-icons/react';

import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLinkItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { languageCodes, languages, type Language } from '@/i18n/languages';

/** The same page in another language. The footer has the same links, without JavaScript. */
export function LanguageMenu({
  language,
  path,
  label,
}: {
  language: Language;
  path: string;
  label: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${label}: ${languages[language]}`}
        className={buttonVariants({ variant: 'secondary', size: 'sm' })}
      >
        <GlobeIcon weight="bold" aria-hidden />
        <span className="uppercase lg:hidden">{language}</span>
        <span className="hidden lg:inline">{languages[language]}</span>
        <CaretDownIcon weight="bold" aria-hidden className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {languageCodes.map((code) => (
          <DropdownMenuLinkItem
            key={code}
            href={`/${code}${path}`}
            hrefLang={code}
            lang={code}
            aria-current={code === language ? 'page' : undefined}
          >
            {languages[code]}
          </DropdownMenuLinkItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
