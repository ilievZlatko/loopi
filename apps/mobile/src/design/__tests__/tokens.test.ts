import { readFileSync } from 'node:fs';
import path from 'node:path';

import { palettes, rgbTriple } from '../tokens';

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
