import { namedEnds, routeEnds, splitDirections, timesAlong, usualGap } from './timetable';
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

describe('usualGap', () => {
  const at = (hm: string) => new Date(`2026-12-10T${hm}:00Z`);

  it('is the median minutes between departures, in any order', () => {
    expect(usualGap([at('08:20'), at('08:00'), at('08:10'), at('09:00')])).toBe(10);
  });

  it('is null for fewer than two', () => {
    expect(usualGap([at('08:00')])).toBeNull();
  });
});

describe('timesAlong', () => {
  const at = (minute: number) => new Date(Date.UTC(2026, 11, 7, 8, minute));
  const trip = (...ids: string[]) => ({
    id: 't',
    pattern: 'p',
    calls: ids.map((stopId, i) => ({ stopId, at: at(i) })),
  });

  it('leaves out the stops a short turn skips', () => {
    expect(timesAlong([A, B, C, D], trip('B', 'C'))).toEqual([undefined, at(0), at(1), undefined]);
  });

  it('keeps the start and the end of a loop apart', () => {
    const loop = [A, B, C, A];
    expect(timesAlong(loop, trip('A', 'B', 'C', 'A'))).toEqual([at(0), at(1), at(2), at(3)]);
    expect(timesAlong(loop, trip('C', 'A'))).toEqual([undefined, undefined, at(0), at(1)]);
  });

  it('skips a stop that isn’t on the route', () => {
    expect(timesAlong([A, C], trip('A', 'B', 'C'))).toEqual([at(0), at(2)]);
  });
});
