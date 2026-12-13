import type { Journey, Leg } from '@loopi/api-client';

import type { LngLat } from '../map-view';
import {
  currentStep,
  legPaths,
  scheduledDistance,
  snappedDistance,
  tripLines,
  tripOver,
} from '../trip-progress';
import { useTrip } from '../trip-store';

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
  names: [string | null, string | null] = [null, null],
): Leg => ({
  mode,
  departure_time: at(departs),
  arrival_time: at(arrives),
  duration_seconds: (arrives - departs) * 60,
  distance_meters: 0,
  from: { name: names[0], lat: 43.2, lon: fromLon },
  to: { name: names[1], lat: 43.2, lon: toLon },
  line: mode === 'bus' ? { name: '31', color: '#5C8B00', text_color: '#FFFFFF' } : undefined,
  headsign: mode === 'bus' ? 'Vinitsa' : undefined,
  stops: [],
  geometry: encode([
    [fromLon, 43.2],
    [toLon, 43.2],
  ]),
});

const journey: Journey = {
  departure_time: at(0),
  arrival_time: at(20),
  duration_seconds: 20 * 60,
  transfers: 0,
  walk_distance_meters: 400,
  walk_seconds: 300,
  best: true,
  legs: [
    leg('walk', 27.9, 27.91, 0, 5, [null, 'Kozirkata']),
    leg('bus', 27.91, 27.93, 8, 18, ['Kozirkata', 'Pametnika']),
    leg('walk', 27.93, 27.935, 18, 20, ['Pametnika', null]),
  ],
};

describe('trip progress', () => {
  const paths = legPaths(journey);
  const [walk, ride] = paths;

  it('lays the legs end to end in metres', () => {
    expect(walk!.length).toBeGreaterThan(800);
    expect(walk!.length).toBeLessThan(820);
    expect(ride!.start).toBeCloseTo(walk!.length);
  });

  it('follows the timetable: moving on a leg, waiting before the next', () => {
    expect(scheduledDistance(paths, ms(0) - 60_000)).toBe(0);
    expect(scheduledDistance(paths, ms(2) + 30_000)).toBeCloseTo(walk!.length / 2);
    // Walked to the stop, the bus hasn't come yet.
    expect(scheduledDistance(paths, ms(6))).toBeCloseTo(ride!.start);
    expect(scheduledDistance(paths, ms(13))).toBeCloseTo(ride!.start + ride!.length / 2);
    expect(scheduledDistance(paths, ms(30))).toBeCloseTo(
      paths.reduce((sum, p) => sum + p.length, 0),
    );
  });

  it('places the rider on the route when they are near it, not when they are far', () => {
    const near = snappedDistance(paths, [27.92, 43.2005]); // about 55 m north
    expect(near).toBeCloseTo(ride!.start + ride!.length / 2, -1);
    expect(snappedDistance(paths, [27.92, 43.21])).toBeUndefined(); // about 1.1 km
  });

  it('greys what is done, colours what is left and marks where the rider is', () => {
    const data = tripLines(paths, ride!.start + ride!.length / 2, '#FFFFFF');
    const parts = data.features.map((f) => `${f.id}:${f.properties.part}`);
    expect(parts).toEqual([
      '0-done:done',
      '1-done:done',
      '1-ride:ride',
      '2-walk:walk',
      'here:here',
    ]);
    const here = data.features.at(-1)!;
    expect(here.properties.color).toBe('#30D158'); // line 31's green, as Apple's
    expect(here.geometry.coordinates).toEqual([expect.closeTo(27.92, 4), expect.closeTo(43.2, 4)]);
  });

  it('says what to do now', () => {
    expect(currentStep(journey, ms(1))).toEqual({
      kind: 'walk',
      to: 'Kozirkata',
      last: false,
      minutes: 4,
    });
    expect(currentStep(journey, ms(6))).toMatchObject({
      kind: 'board',
      stop: 'Kozirkata',
      minutes: 2,
    });
    expect(currentStep(journey, ms(10))).toMatchObject({
      kind: 'ride',
      stop: 'Pametnika',
      minutes: 8,
    });
    expect(currentStep(journey, ms(19))).toEqual({
      kind: 'walk',
      to: null,
      last: true,
      minutes: 1,
    });
    expect(currentStep(journey, ms(21))).toEqual({ kind: 'arrived' });
  });

  it('ends a minute after arrival', () => {
    expect(tripOver(journey, ms(20) + 30_000)).toBe(false);
    expect(tripOver(journey, ms(21) + 1)).toBe(true);
  });
});

describe('starting a trip', () => {
  afterEach(() => useTrip.getState().clear());

  it('starts the journey the ticket was bought for, once bought', () => {
    useTrip.getState().setOpen(0);
    useTrip.getState().setBuyingFor({ journey, toLabel: 'Sea Garden' });
    expect(useTrip.getState().travelling).toBeUndefined();
    useTrip.getState().startBought();
    expect(useTrip.getState()).toMatchObject({
      travelling: { journey, toLabel: 'Sea Garden' },
      buyingFor: undefined,
      open: undefined,
    });
  });

  it('does nothing when no ticket was being bought for a trip', () => {
    useTrip.getState().startBought();
    expect(useTrip.getState().travelling).toBeUndefined();
  });

  it('ends back on the map home', () => {
    useTrip.getState().setEndpoint('to', { kind: 'current' });
    useTrip.setState({ travelling: { journey, toLabel: 'Sea Garden' } });
    useTrip.getState().endTrip();
    expect(useTrip.getState()).toMatchObject({ travelling: undefined, to: undefined });
  });
});

describe('replanFromHere', () => {
  it('ends the trip and plans from the rider to the same B, now', () => {
    const journey = {
      legs: [{ to: { name: 'Sea Garden', lat: 43.2, lon: 27.92 } }],
    } as unknown as Journey;
    useTrip.setState({ travelling: { journey, toLabel: 'Sea Garden' }, to: undefined });
    useTrip.getState().replanFromHere(5_000);
    const s = useTrip.getState();
    expect(s.travelling).toBeUndefined();
    expect(s.from).toEqual({ kind: 'current' });
    expect(s.to).toMatchObject({ kind: 'place', place: { name: 'Sea Garden', lat: 43.2 } });
    expect(s.when).toEqual({ mode: 'now' });
    expect(s.missed).toEqual({ reason: 'offRoute', line: '', stop: '', at: 5_000 });
  });
});
