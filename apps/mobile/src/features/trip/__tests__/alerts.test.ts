import type { Journey, Leg } from '@loopi/api-client';

import type { LngLat } from '@/features/plan/map-view';
import { legPaths } from '@/features/plan/trip-progress';

import { dueAlerts, nextStop, rideStops, tripAlerts, upcomingAlerts } from '../alerts';
import { arrivalStats, formatDistance } from '../arrival';
import { simulate, simulatedNow } from '../simulation';

/** Encodes points as a precision-5 polyline, as OpenTripPlanner sends them. */
function encode(points: LngLat[]): string {
  let out = '';
  let lastLat = 0;
  let lastLon = 0;
  const put = (value: number) => {
    let v = value < 0 ? ~(value << 1) : value << 1;
    while (v >= 0x20) {
      out += String.fromCharCode((0x20 | (v & 0x1f)) + 63);
      v >>= 5;
    }
    out += String.fromCharCode(v + 63);
  };
  for (const [lon, lat] of points) {
    const la = Math.round(lat * 1e5);
    const lo = Math.round(lon * 1e5);
    put(la - lastLat);
    put(lo - lastLon);
    lastLat = la;
    lastLon = lo;
  }
  return out;
}

const at = (minute: number) => `2026-12-08T07:${String(minute).padStart(2, '0')}:00.000Z`;
const ms = (minute: number) => Date.parse(at(minute));

// Due east along latitude 43.2: 0.01° of longitude is about 811 m.
const leg = (
  mode: 'walk' | 'bus',
  fromLon: number,
  toLon: number,
  departs: number,
  arrives: number,
  names: [string | null, string | null],
  stops: number[] = [],
  meters = 0,
): Leg => ({
  mode,
  departure_time: at(departs),
  arrival_time: at(arrives),
  duration_seconds: (arrives - departs) * 60,
  distance_meters: meters,
  from: { name: names[0], lat: 43.2, lon: fromLon },
  to: { name: names[1], lat: 43.2, lon: toLon },
  line: mode === 'bus' ? { name: '31', color: '#5C8B00', text_color: '#FFFFFF' } : undefined,
  headsign: mode === 'bus' ? 'Vinitsa' : undefined,
  stops: stops.map((lon, i) => ({ name: `Stop ${i + 1}`, lat: 43.2, lon })),
  geometry: encode([
    [fromLon, 43.2],
    [toLon, 43.2],
  ]),
});

// Walk 5 min, wait, bus 08–18 past two stops, then a transfer to a second
// bus 20–30 with no stop between, and a last short walk.
const journey: Journey = {
  departure_time: at(0),
  arrival_time: at(32),
  duration_seconds: 32 * 60,
  transfers: 1,
  walk_distance_meters: 1200,
  walk_seconds: 420,
  best: true,
  legs: [
    leg('walk', 27.9, 27.91, 0, 5, [null, 'Kozirkata'], [], 800),
    leg('bus', 27.91, 27.94, 8, 18, ['Kozirkata', 'Pametnika'], [27.92, 27.93], 2400),
    leg('bus', 27.94, 27.96, 20, 30, ['Pametnika', 'Opera'], [], 1600),
    leg('walk', 27.96, 27.965, 30, 32, ['Opera', null], [], 400),
  ],
};

const paths = legPaths(journey);
const total = paths.reduce((sum, p) => sum + p.length, 0);
const [, ride1, ride2] = paths;

describe('ride stops', () => {
  const rides = rideStops(paths);

  it('places each ride’s stops along the trip, ending at the stop to get off', () => {
    expect(rides).toHaveLength(2);
    expect(rides[0]!.stops.map((s) => s.name)).toEqual(['Stop 1', 'Stop 2', 'Pametnika']);
    expect(rides[0]!.stops[0]!.at).toBeCloseTo(ride1!.start + ride1!.length / 3, -1);
    expect(rides[1]!.stops.map((s) => s.name)).toEqual(['Opera']);
  });

  it('names the next stop and counts the stops left on the ride', () => {
    expect(nextStop(rides, ride1!.start + 10)).toMatchObject({ name: 'Stop 1', stopsLeft: 3 });
    const pastSecond = ride1!.start + (ride1!.length * 2) / 3 + 10;
    expect(nextStop(rides, pastSecond)).toMatchObject({ name: 'Pametnika', stopsLeft: 1 });
    // Walking: no ride, no next stop.
    expect(nextStop(rides, 100)).toBeUndefined();
  });
});

describe('trip alerts', () => {
  const alerts = tripAlerts(journey, paths);
  const byKey = Object.fromEntries(alerts.map((a) => [a.key, a]));

  it('times them by the timetable', () => {
    expect(alerts.map((a) => a.key)).toEqual([
      'busDue-1',
      'getOff-1',
      'busDue-2',
      'getOff-2',
      'arrived',
    ]);
    // Two minutes before each bus.
    expect(byKey['busDue-1']!.due).toBe(ms(6));
    expect(byKey['busDue-2']!.due).toBe(ms(18));
    // As the bus leaves the stop before the rider's: two thirds of 08–18.
    expect(byKey['getOff-1']!.due).toBeCloseTo(ms(8) + (2 / 3) * 10 * 60_000, -4);
    // No stop between: a minute before it arrives.
    expect(byKey['getOff-2']!.due).toBe(ms(29));
    expect(byKey.arrived!.due).toBe(ms(32));
  });

  it('comes once, by the clock or sooner by where the rider is', () => {
    const none = new Set<string>();
    // Walking to the stop, well before the bus.
    expect(dueAlerts(alerts, ms(1), 100, none)).toEqual([]);
    // The bus is due.
    expect(dueAlerts(alerts, ms(6), ride1!.start, none).map((a) => a.key)).toEqual(['busDue-1']);
    // Shown already: not again.
    expect(dueAlerts(alerts, ms(7), ride1!.start, new Set(['busDue-1']))).toEqual([]);
    // The bus runs early: the rider is past the stop before theirs by 14:00.
    const pastSecond = ride1!.start + (ride1!.length * 2) / 3 + 5;
    expect(dueAlerts(alerts, ms(14), pastSecond, new Set(['busDue-1'])).map((a) => a.key)).toEqual([
      'getOff-1',
    ]);
    // At the end, by position.
    const shown = new Set(['busDue-1', 'getOff-1', 'busDue-2', 'getOff-2']);
    expect(dueAlerts(alerts, ms(31), total - 10, shown).map((a) => a.key)).toEqual(['arrived']);
  });

  it('stays quiet when it would come too late', () => {
    // Joined the trip after the first bus left: no "bus due" for it.
    expect(dueAlerts(alerts, ms(9), ride1!.start + 50, new Set()).map((a) => a.key)).toEqual([]);
    // Past that ride already: no "get off next" for it.
    expect(
      dueAlerts(alerts, ms(19), ride2!.start, new Set(['busDue-1'])).map((a) => a.key),
    ).toEqual(['busDue-2']);
    expect(upcomingAlerts(alerts, ms(19)).map((a) => a.key)).toEqual(['getOff-2', 'arrived']);
  });
});

describe('simulated trip', () => {
  it('runs the trip’s clock faster from just before it starts', () => {
    const real = 1_000_000;
    const sim = simulate(journey.departure_time, 20, real);
    expect(simulatedNow(sim, real)).toBe(ms(0) - 30_000);
    // A real minute is 20 trip minutes.
    expect(simulatedNow(sim, real + 60_000)).toBe(ms(20) - 30_000);
  });

  it('changes speed without jumping', () => {
    const sim = simulate(journey.departure_time, 5, 0);
    const slower = simulate(journey.departure_time, 1, 60_000, sim);
    expect(simulatedNow(slower, 60_000)).toBe(simulatedNow(sim, 60_000));
    expect(simulatedNow(slower, 120_000) - simulatedNow(slower, 60_000)).toBe(60_000);
  });
});

describe('arrival summary', () => {
  it('adds up the trip and says how early it was', () => {
    expect(arrivalStats(journey, ms(29))).toEqual({
      tripSeconds: 29 * 60,
      minutesEarly: 3,
      rideMeters: 4000,
      walkMeters: 1200,
    });
    expect(arrivalStats(journey, ms(33)).minutesEarly).toBe(0);
  });

  it('writes distances in metres or kilometres', () => {
    expect(formatDistance(846, 'en')).toBe('850 m');
    expect(formatDistance(4000, 'en')).toBe('4 km');
    expect(formatDistance(4250, 'de')).toBe('4,3 km');
  });
});
