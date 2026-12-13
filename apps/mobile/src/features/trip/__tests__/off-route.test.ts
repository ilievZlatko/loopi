import type { Leg } from '@loopi/api-client';

import type { LngLat } from '@/features/plan/map-view';
import type { LegPath } from '@/features/plan/trip-progress';

import {
  metersOffRoute,
  OFF_ROUTE_MS,
  offerNewRoute,
  ON_ROUTE,
  usablePosition,
  watchOffRoute,
} from '../off-route';

// A straight east-west route through Varna, about 1 km long.
const route: LegPath[] = [
  {
    leg: {} as Leg,
    points: [
      [27.9, 43.2],
      [27.912, 43.2],
    ],
    start: 0,
    length: 975,
  },
];
// 0.001° of latitude is about 111 m.
const north = (metres: number): LngLat => [27.906, 43.2 + metres / 111_000];

describe('usablePosition', () => {
  const now = 1_000_000;

  it('takes a recent, sure fix', () => {
    expect(usablePosition({ position: north(0), accuracy: 20, at: now - 5_000 }, now)).toEqual(
      north(0),
    );
    // A simulator or an older API may not say how sure it is.
    expect(usablePosition({ position: north(0) }, now)).toEqual(north(0));
  });

  it('drops a weak or old fix, so the timetable takes over', () => {
    expect(usablePosition({ position: north(0), accuracy: 120, at: now }, now)).toBeUndefined();
    expect(
      usablePosition({ position: north(0), accuracy: 10, at: now - 45_000 }, now),
    ).toBeUndefined();
    expect(usablePosition({}, now)).toBeUndefined();
  });
});

describe('metersOffRoute', () => {
  it('measures the distance to the nearest point of the route', () => {
    expect(metersOffRoute(route, north(200))).toBeCloseTo(200, -1);
    expect(metersOffRoute(route, north(0))).toBeCloseTo(0, 0);
    expect(metersOffRoute(route, undefined)).toBeUndefined();
  });
});

describe('watchOffRoute', () => {
  it('offers a new route after a minute more than 150 m away', () => {
    let watch = watchOffRoute(ON_ROUTE, 200, 0);
    expect(watch.since).toBe(0);
    expect(offerNewRoute(watch, OFF_ROUTE_MS - 1)).toBe(false);
    watch = watchOffRoute(watch, 260, 30_000);
    expect(watch.since).toBe(0);
    expect(offerNewRoute(watch, OFF_ROUTE_MS)).toBe(true);
  });

  it('starts over when the rider is back on the route', () => {
    const away = watchOffRoute(ON_ROUTE, 200, 0);
    const back = watchOffRoute(away, 100, 40_000);
    expect(back).toEqual(ON_ROUTE);
    expect(offerNewRoute(watchOffRoute(back, 200, 50_000), OFF_ROUTE_MS + 40_000)).toBe(false);
  });

  it('lets weak GPS neither raise nor clear it', () => {
    const away = watchOffRoute(ON_ROUTE, 200, 0);
    expect(watchOffRoute(away, undefined, 30_000)).toBe(away);
    expect(watchOffRoute(ON_ROUTE, undefined, 0)).toBe(ON_ROUTE);
  });

  it('stops asking after Keep going, until back on the route', () => {
    const dismissed = { ...watchOffRoute(ON_ROUTE, 200, 0), dismissed: true };
    expect(offerNewRoute(watchOffRoute(dismissed, 400, 90_000), 90_000)).toBe(false);
    const back = watchOffRoute(dismissed, 50, 100_000);
    expect(back.dismissed).toBe(false);
  });

  it('keeps the same object while nothing changes', () => {
    expect(watchOffRoute(ON_ROUTE, 20, 0)).toBe(ON_ROUTE);
  });
});
