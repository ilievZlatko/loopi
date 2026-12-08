import { readFileSync } from 'node:fs';
import path from 'node:path';

import { palette, rgbTriple } from '../tokens';

/** global.css must hold the same colours as tokens.ts. */
describe('colour tokens', () => {
  const css = readFileSync(path.join(__dirname, '../../../global.css'), 'utf8');
  const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

  it.each(Object.keys(palette))('%s matches', (name) => {
    const key = name as keyof typeof palette;
    expect(css).toContain(`--color-${kebab(name)}: ${rgbTriple(palette[key])};`);
  });

  it('has no dark scheme', () => {
    expect(css).not.toContain('prefers-color-scheme');
  });
});
