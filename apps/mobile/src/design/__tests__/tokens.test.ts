import { readFileSync } from 'node:fs';
import path from 'node:path';

import { palette, rgbTriple } from '../tokens';

/** global.css must hold the same colours as tokens.ts, in both schemes. */
describe('colour tokens', () => {
  const css = readFileSync(path.join(__dirname, '../../../global.css'), 'utf8');
  const [light, dark] = css.split('@media (prefers-color-scheme: dark)');
  const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

  it.each(Object.keys(palette.light))('%s matches', (name) => {
    const key = name as keyof typeof palette.light;
    expect(light).toContain(`--color-${kebab(name)}: ${rgbTriple(palette.light[key])};`);
    expect(dark).toContain(`--color-${kebab(name)}: ${rgbTriple(palette.dark[key])};`);
  });
});
