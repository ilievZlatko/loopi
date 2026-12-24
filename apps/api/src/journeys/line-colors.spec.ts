import { contrast, lineColors } from './line-colors';

describe('lineColors', () => {
  it.each([
    ['BE1E2D', '#BE1E2D', '#FFFFFF'], // Sofia's buses
    ['F7941D', '#F7941D', '#1F1B33'], // its trams
    ['FFDE17', '#FFDE17', '#1F1B33'], // metro line 4
    ['5c8b00', '#5C8B00', '#FFFFFF'], // Varna's line 31
  ])('puts readable text on %s', (feed, color, text) => {
    expect(lineColors(feed)).toEqual({ color, text_color: text });
  });

  it.each([undefined, '', 'red'])('uses the neutral colour for %s', (feed) => {
    const { color, text_color } = lineColors(feed);
    expect(contrast(color, text_color)).toBeGreaterThan(4.5);
    // Seen on Aura's light and dark backgrounds.
    expect(contrast(color, '#F8F4FC')).toBeGreaterThan(3);
    expect(contrast(color, '#100C22')).toBeGreaterThan(3);
  });
});
