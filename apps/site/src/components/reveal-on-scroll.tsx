'use client';

import { useEffect, useRef } from 'react';

/**
 * The page's content. Everything inside with the class `reveal` (globals.css) appears the
 * first time it scrolls into view. Only what is still below the screen gets hidden, and
 * only from here, so nothing flashes and nothing is lost without JavaScript.
 */
export function RevealOnScroll({ children }: { children: React.ReactNode }) {
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          target.setAttribute('data-reveal', 'shown');
          observer.unobserve(target);
        }
      },
      // Counts from a little above the bottom of the screen, and everything above the screen too:
      // a link to a section further down must not leave gaps behind it.
      { rootMargin: '1000000px 0px -12% 0px' },
    );

    const waiting = [
      ...(main.current?.querySelectorAll('.reveal:not([data-reveal])') ?? []),
    ].filter((element) => element.getBoundingClientRect().top >= window.innerHeight);
    for (const element of waiting) {
      element.setAttribute('data-reveal', 'waiting');
      observer.observe(element);
    }

    return () => {
      observer.disconnect();
      for (const element of waiting) {
        if (element.getAttribute('data-reveal') === 'waiting') {
          element.removeAttribute('data-reveal');
        }
      }
    };
  }, []);

  return (
    <main ref={main} id="content" tabIndex={-1} className="flex-1 outline-none">
      {children}
    </main>
  );
}
