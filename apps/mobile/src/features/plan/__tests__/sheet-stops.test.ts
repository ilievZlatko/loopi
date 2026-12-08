import { nearestStop } from '../sheet-stops';

describe('nearestStop', () => {
  const stops = [0, 300, 560];

  it('picks the closest of full, half and small', () => {
    expect(nearestStop(20, stops)).toBe(0);
    expect(nearestStop(260, stops)).toBe(300);
    expect(nearestStop(500, stops)).toBe(560);
  });

  it('keeps a flick past either end on the last stop', () => {
    expect(nearestStop(-400, stops)).toBe(0);
    expect(nearestStop(900, stops)).toBe(560);
  });

  it('settles a tie on the taller stop', () => {
    expect(nearestStop(150, stops)).toBe(0);
  });
});
