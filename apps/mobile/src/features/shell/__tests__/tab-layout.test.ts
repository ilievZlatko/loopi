import { pillFrame, tabLeft, tabWidth } from '../tab-layout';

const sizes = { tab: 44, pill: 64, gap: 2 };
const barWidth = (position: number) => tabLeft(4, position, sizes) + tabWidth(4, position, sizes);

describe('tab layout', () => {
  it('widens only the selected tab into a pill', () => {
    expect([0, 1, 2, 3, 4].map((i) => tabWidth(i, 2, sizes))).toEqual([44, 44, 64, 44, 44]);
  });

  it('sets the pill over the selected tab', () => {
    expect(pillFrame(2, 5, sizes)).toEqual({ x: 92, width: 64 });
    expect(pillFrame(0, 5, sizes)).toEqual({ x: 0, width: 64 });
    expect(pillFrame(4, 5, sizes)).toEqual({ x: 184, width: 64 });
  });

  it('keeps the bar one width while the pill slides', () => {
    expect(barWidth(0)).toBe(4 * 44 + 64 + 4 * 2);
    expect(barWidth(1.5)).toBeCloseTo(barWidth(0));
    expect(barWidth(3.25)).toBeCloseTo(barWidth(0));
  });

  it('moves the pill half-way between two tabs half-way through the slide', () => {
    const half = pillFrame(0.5, 5, sizes);
    expect(half.width).toBeCloseTo(54);
    expect(half.x).toBeCloseTo((0 + tabLeft(1, 0.5, sizes)) / 2);
  });
});
