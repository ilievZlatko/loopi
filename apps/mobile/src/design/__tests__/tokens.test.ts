import { readFileSync } from 'node:fs';
import path from 'node:path';

import { palettes, radius, rgbTriple } from '../tokens';

/** global.css must hold the same colours as tokens.ts, light at the root and dark under the media query. */
describe('colour tokens', () => {
  const css = readFileSync(path.join(__dirname, '../../../global.css'), 'utf8');
  const [lightCss, darkCss] = css.split('@media (prefers-color-scheme: dark)');
  const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

  it('has a dark scheme', () => {
    expect(darkCss).toBeDefined();
  });

  it.each(Object.keys(palettes.light))('%s matches in both schemes', (name) => {
    const key = name as keyof typeof palettes.light;
    expect(lightCss).toContain(`--color-${kebab(name)}: ${rgbTriple(palettes.light[key])};`);
    expect(darkCss).toContain(`--color-${kebab(name)}: ${rgbTriple(palettes.dark[key])};`);
  });

  it('gives both schemes the same tokens', () => {
    expect(Object.keys(palettes.dark)).toEqual(Object.keys(palettes.light));
  });
});

describe('radius tokens', () => {
  it('match the classes in the Tailwind theme', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const config = require('../../../tailwind.config.js') as {
      theme: { extend: { borderRadius: Record<string, string> } };
    };
    const classes = Object.fromEntries(
      Object.entries(config.theme.extend.borderRadius).map(([k, v]) => [k, parseInt(v, 10)]),
    );
    expect(classes).toEqual(radius);
  });
});

/** WCAG 2.1 contrast ratio between two `#RRGGBB` colours. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * lin(r!) + 0.7152 * lin(g!) + 0.0722 * lin(b!);
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe('contrast', () => {
  // Text colours and the backgrounds they sit on (WCAG AA, 4.5:1 for body text).
  const pairs = [
    ['text', 'bg'],
    ['text', 'surface'],
    ['text', 'field'],
    ['textMuted', 'bg'],
    ['textMuted', 'surface'],
    ['textMuted', 'field'],
    ['primaryText', 'bg'],
    ['primaryText', 'surface'],
    ['primaryText', 'primarySoft'],
    ['ink', 'primary'],
    ['onAccent', 'accent'],
    ['onCta', 'cta'],
    ['danger', 'bg'],
    ['danger', 'surface'],
    ['danger', 'field'],
  ] as const;

  it.each(['light', 'dark'] as const)('reads at 4.5:1 or more in %s', (scheme) => {
    const p = palettes[scheme];
    for (const [fg, bg] of pairs) {
      expect({ pair: `${fg} on ${bg}`, ratio: contrast(p[fg], p[bg]) >= 4.5 }).toEqual({
        pair: `${fg} on ${bg}`,
        ratio: true,
      });
    }
  });
});
