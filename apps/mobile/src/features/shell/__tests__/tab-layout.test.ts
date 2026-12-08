import { pillFrame, SELECTED_GROW, tabFrame, tabWeight } from '../tab-layout';

describe('tab layout', () => {
  // Five tabs in a 360 row with 2 between them: 352 to share.
  const frame = (index: number, position: number) => tabFrame(index, position, 5, 360, 2);

  it('gives the selected tab a wider share', () => {
    expect(tabWeight(2, 2)).toBe(SELECTED_GROW);
    expect(tabWeight(1, 2)).toBe(1);
    const unit = 352 / (4 + SELECTED_GROW);
    expect(frame(0, 2)).toEqual({ x: 0, width: unit });
    expect(frame(2, 2).width).toBeCloseTo(unit * SELECTED_GROW);
    expect(frame(3, 2).x).toBeCloseTo(unit * (2 + SELECTED_GROW) + 6);
  });

  it('fills the row exactly, wherever the selection is', () => {
    for (const position of [0, 1.5, 2.25, 4]) {
      const last = frame(4, position);
      expect(last.x + last.width).toBeCloseTo(360);
    }
  });

  it('puts the pill on the selected tab, and between two while it slides', () => {
    expect(pillFrame(3, 5, 360, 2)).toEqual(frame(3, 3));
    const half = pillFrame(1.5, 5, 360, 2);
    expect(half.x).toBeGreaterThan(frame(1, 1.5).x);
    expect(half.x).toBeLessThan(frame(2, 1.5).x);
    expect(pillFrame(4, 5, 360, 2)).toEqual(frame(4, 4));
  });
});
