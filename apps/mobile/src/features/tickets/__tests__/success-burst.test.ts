import { confettiDots } from '../success-burst';

describe('confettiDots', () => {
  const dots = confettiDots(8, 64);

  it('places the asked number of dots, alternating far and near', () => {
    expect(dots).toHaveLength(8);
    const distance = (d: { x: number; y: number }) => Math.round(Math.hypot(d.x, d.y));
    expect(dots.map(distance)).toEqual([64, 50, 64, 50, 64, 50, 64, 50]);
    expect(dots.map((d) => d.size)).toEqual([8, 6, 8, 6, 8, 6, 8, 6]);
  });

  it('keeps every dot off the spot right above the check', () => {
    expect(dots.every((d) => !(Math.abs(d.x) < 4 && d.y < 0))).toBe(true);
  });

  it('takes the three colours in turn', () => {
    expect(dots.map((d) => d.tone)).toEqual([0, 1, 2, 0, 1, 2, 0, 1]);
  });
});
