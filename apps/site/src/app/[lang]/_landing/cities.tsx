import { Fragment } from 'react';

import { container } from '@/components/page';
import { getTexts } from '@/i18n';

/** The names follow each other, a little faster each time. */
const delays = ['', 'lg:[--delay:100ms]', 'lg:[--delay:180ms]', 'lg:[--delay:240ms]'];

export async function Cities() {
  const { cities } = (await getTexts()).t.landing;
  const total = cities.names.join('').length;

  return (
    <section id="cities" className={`${container} pt-24 lg:pt-37.5`}>
      <h2 className="reveal text-subtitle">{cities.title}</h2>
      {/* On one line, as big as fits. Cyrillic letters are wider. */}
      <ul
        className="mt-6 flex flex-col justify-between text-[min(4.875rem,20vw)] leading-[1.04] font-light tracking-[-0.04em] lg:flex-row lg:items-center [--letter:0.47] lg:text-[length:min(5.8125rem,(min(75rem,100vw-2.5rem)-13.5rem)/(var(--total)*var(--letter)))] [&:lang(bg)]:[--letter:0.53] [&:lang(uk)]:[--letter:0.53]"
        style={{ '--total': total } as React.CSSProperties}
      >
        {cities.names.map((name, index) => (
          <Fragment key={name}>
            {index > 0 && (
              <li
                aria-hidden
                className={`reveal bg-foreground size-4 shrink-0 translate-y-1 rounded-full [--from:0_0.25rem] max-lg:hidden ${delays[index]}`}
              />
            )}
            <li className={`reveal [--from:0_0.5em] ${delays[index]}`}>{name}</li>
          </Fragment>
        ))}
      </ul>
      <div className="reveal text-lead mt-8 grid gap-6 lg:grid-cols-2 lg:gap-20">
        <p className="max-w-130">{cities.every}</p>
        <p className="text-muted-foreground max-w-140">{cities.live}</p>
      </div>
    </section>
  );
}
