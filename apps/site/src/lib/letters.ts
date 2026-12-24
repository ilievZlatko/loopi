import type { CSSProperties } from 'react';

/** The longest word, for the `fit` class, which keeps big type inside the screen. */
export function letters(...texts: string[]): CSSProperties {
  const words = texts.flatMap((text) => text.split(' '));
  return { '--letters': Math.max(...words.map((word) => word.length)) } as CSSProperties;
}
