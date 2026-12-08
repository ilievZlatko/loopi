import { pillFrame } from '../tab-layout';

describe('tab layout', () => {
  it('gives each tab an equal share of the bar', () => {
    expect(pillFrame(0, 5, 350)).toEqual({ x: 0, width: 70 });
    expect(pillFrame(2, 5, 350)).toEqual({ x: 140, width: 70 });
    expect(pillFrame(4, 5, 350)).toEqual({ x: 280, width: 70 });
  });

  it('moves the pill half-way between two tabs half-way through the slide', () => {
    expect(pillFrame(1.5, 5, 350)).toEqual({ x: 105, width: 70 });
  });

  it('keeps the pill inside the bar', () => {
    expect(pillFrame(-1, 5, 350).x).toBe(0);
    expect(pillFrame(9, 5, 350).x).toBe(280);
  });
});
