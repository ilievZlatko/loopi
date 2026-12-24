import {
  dateCovered,
  localDate,
  namedEnds,
  routeEnds,
  splitDirections,
  usualGap,
} from './timetable';
import type { PlannerPattern } from './trip-planner';

const stop = (id: string, lat: number, lon: number) => ({ id, name: id, lat, lon });
// A line running west to east along a street, with a short turn and a depot run.
const A = stop('A', 43.2, 27.9);
const B = stop('B', 43.2, 27.91);
const C = stop('C', 43.2, 27.92);
const D = stop('D', 43.2, 27.93);
const pattern = (
  code: string,
  stops: ReturnType<typeof stop>[],
  trips: number,
): PlannerPattern => ({
  code,
  stops,
  trips,
});

describe('splitDirections', () => {
  it('puts each variant with the busiest pattern it runs alongside', () => {
    const directions = splitDirections([
      pattern('back', [D, C, B, A], 40),
      pattern('out', [A, B, C, D], 50),
      pattern('short-out', [B, C, D], 5),
      pattern('short-back', [C, B], 3),
    ]);
    expect(directions).toHaveLength(2);
    expect(directions[0]).toMatchObject({ id: 0, codes: ['out', 'short-out'] });
    expect(directions[0]!.main.code).toBe('out');
    expect(directions[1]).toMatchObject({ id: 1, codes: ['back', 'short-back'] });
    expect(directions[1]!.main.code).toBe('back');
  });

  it('gives a line that only runs one way a single direction', () => {
    expect(splitDirections([pattern('loop', [A, B, C, A], 10)])).toHaveLength(1);
  });

  it('ignores patterns with fewer than two stops', () => {
    expect(splitDirections([pattern('odd', [A], 99)])).toEqual([]);
  });
});

describe('routeEnds', () => {
  it('is the first and the last stop', () => {
    expect(routeEnds([A, B, C])).toEqual({ from: A, to: C });
  });

  it('is the start and the farthest stop of a loop, whose two ends can be two platforms', () => {
    expect(routeEnds([A, B, D, C, A])).toEqual({ from: A, to: D });
    const start = { ...A, name: 'МЕТРОСТАНЦИЯ БИЗНЕС ПАРК (4) (B)' };
    const end = { ...B, name: 'МЕТРОСТАНЦИЯ БИЗНЕС ПАРК' };
    expect(routeEnds([start, D, end])).toEqual({ from: start, to: D });
  });
});

describe('namedEnds', () => {
  it('takes the ends in each language', () => {
    expect(namedEnds('ЖП Гара - Елпром / Railway Station - Elprom')).toEqual({
      from: { name: 'ЖП Гара / Railway Station' },
      to: { name: 'Елпром / Elprom' },
    });
  });

  it('keeps dashes inside a name and uses the outer ends of a longer route', () => {
    expect(
      namedEnds('ЖП Гара - кв. Виница - Аладжа м-р / Railway Station - Vinitsa - Aladzha'),
    ).toEqual({
      from: { name: 'ЖП Гара / Railway Station' },
      to: { name: 'Аладжа м-р / Aladzha' },
    });
  });

  it('is undefined when the name has no ends', () => {
    expect(namedEnds('')).toBeUndefined();
    expect(namedEnds('409 шатъл')).toBeUndefined();
  });
});

describe('dates', () => {
  const range = {
    start: new Date('2026-08-13T00:00:00+03:00'),
    end: new Date('2027-01-01T00:00:00+02:00'),
  };

  it('gives the Varna date, which is a day ahead late in the UTC evening', () => {
    expect(localDate(new Date('2026-12-10T21:30:00Z'))).toBe('2026-12-10');
    expect(localDate(new Date('2026-12-10T22:30:00Z'))).toBe('2026-12-11');
  });

  it('knows which days the timetable covers', () => {
    expect(dateCovered('2026-08-13', range)).toBe(true);
    expect(dateCovered('2026-12-31', range)).toBe(true);
    expect(dateCovered('2027-01-01', range)).toBe(false);
    expect(dateCovered('2026-08-12', range)).toBe(false);
  });
});

describe('usualGap', () => {
  const at = (hm: string) => new Date(`2026-12-10T${hm}:00Z`);

  it('is the median minutes between departures, in any order', () => {
    expect(usualGap([at('08:20'), at('08:00'), at('08:10'), at('09:00')])).toBe(10);
  });

  it('is null for fewer than two', () => {
    expect(usualGap([at('08:00')])).toBeNull();
  });
});
