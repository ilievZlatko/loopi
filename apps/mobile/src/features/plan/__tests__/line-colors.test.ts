import { lineColor, lineColorName } from '../line-colors';

describe('line colours', () => {
  it.each([
    ['FF4C5E', 'red'],
    ['F02C40', 'red'],
    ['D73800', 'orange'],
    ['FC9E17', 'orange'],
    ['326B00', 'green'],
    ['7EB900', 'green'],
    ['1A17AA', 'blue'],
    ['403CFA', 'blue'],
    ['5439DD', 'indigo'],
    ['DD34C3', 'purple'],
    ['E53494', 'pink'],
    ['#808080', 'gray'],
  ])('matches %s to Apple %s', (feed, name) => {
    expect(lineColorName(feed)).toBe(name);
  });

  it('falls back to grey without a usable colour', () => {
    expect(lineColorName(undefined)).toBe('gray');
    expect(lineColorName('not a colour')).toBe('gray');
  });

  it('gives the text that reads on the colour', () => {
    expect(lineColor('FF4C5E')).toEqual({ color: '#FF453A', text: '#FFFFFF' });
    expect(lineColor('326B00')).toEqual({ color: '#30D158', text: '#000000' });
  });
});
