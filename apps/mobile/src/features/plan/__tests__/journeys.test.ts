import type { Journey, Leg } from '@loopi/api-client';

import {
  badgeName,
  decodePolyline,
  drawUpTo,
  formatClock,
  formatDuration,
  journeyBounds,
  journeyLines,
  leavesInMinutes,
  sortJourneys,
} from '../journeys';
import { nextQuarter } from '../TimeChooser';
import { endpointLabel, endpointPoint, useTrip } from '../trip-store';

// Google's documented example: (38.5, -120.2), (40.7, -120.95), (43.252, -126.453).
const EXAMPLE = '_p~iF~ps|U_ulLnnqC_mqNvxq`@';

function leg(mode: Leg['mode'], minutes: number, line?: string): Leg {
  return {
    mode,
    departure_time: '2026-12-08T07:00:00.000Z',
    arrival_time: '2026-12-08T07:10:00.000Z',
    duration_seconds: minutes * 60,
    distance_meters: 500,
    from: { name: null, lat: 0, lon: 0 },
    to: { name: null, lat: 0, lon: 0 },
    line: line ? { name: line, color: '#5C8B00', text_color: '#FFFFFF' } : undefined,
    stops: [],
    geometry: EXAMPLE,
  };
}

function journey(arrive: string, duration: number, transfers: number, walk: number): Journey {
  return {
    departure_time: '2026-12-08T07:00:00.000Z',
    arrival_time: `2026-12-08T${arrive}:00.000Z`,
    duration_seconds: duration * 60,
    transfers,
    walk_distance_meters: walk,
    walk_seconds: 300,
    best: false,
    legs: [leg('walk', 3), leg('bus', 10, '31')],
  };
}

describe('sortJourneys', () => {
  const a = journey('07:30', 30, 1, 400);
  const b = journey('07:25', 25, 2, 200);
  const c = journey('07:35', 35, 0, 600);
  const d = journey('07:28', 25, 2, 100);

  it('keeps the API order for Best', () => {
    expect(sortJourneys([a, b, c], 'best')).toEqual([a, b, c]);
  });

  it('sorts by duration, changes or walking, ties by arrival', () => {
    expect(sortJourneys([a, b, c, d], 'fastest')).toEqual([b, d, a, c]);
    expect(sortJourneys([a, b, c, d], 'fewestChanges')).toEqual([c, a, b, d]);
    expect(sortJourneys([a, b, c, d], 'leastWalking')).toEqual([d, b, a, c]);
  });
});

describe('badgeName', () => {
  it('drops the space between a line number and its letter', () => {
    expect(badgeName('209 Б')).toBe('209Б');
    expect(badgeName('46 Б')).toBe('46Б');
    expect(badgeName('17')).toBe('17');
    expect(badgeName('E 1')).toBe('E 1');
  });
});

describe('formatting', () => {
  const words = { hours: (h: number) => `${h} h`, minutes: (m: number) => `${m} min` };

  it('formats durations, rounding up to whole minutes', () => {
    expect(formatDuration(30, words)).toBe('1 min');
    expect(formatDuration(25 * 60, words)).toBe('25 min');
    expect(formatDuration(60 * 60, words)).toBe('1 h');
    expect(formatDuration(65 * 60 + 10, words)).toBe('1 h 6 min');
  });

  it('shows clock times in Varna time', () => {
    expect(formatClock('2026-12-08T07:05:00Z', 'en')).toBe('09:05');
    expect(formatClock('2026-07-08T07:05:00Z', 'bg')).toBe('10:05');
  });

  it('counts the minutes until leaving, never below zero', () => {
    const j = journey('07:30', 30, 0, 0);
    expect(leavesInMinutes(j, new Date('2026-12-08T06:52:30Z'))).toBe(7);
    expect(leavesInMinutes(j, new Date('2026-12-08T07:03:00Z'))).toBe(0);
  });

  it('gives the next quarter hour', () => {
    expect(nextQuarter(new Date('2026-12-08T07:01:00Z')).toISOString()).toBe(
      '2026-12-08T07:15:00.000Z',
    );
    expect(nextQuarter(new Date('2026-12-08T07:15:00Z')).toISOString()).toBe(
      '2026-12-08T07:15:00.000Z',
    );
  });
});

describe('map lines', () => {
  it('decodes an encoded polyline to longitude and latitude', () => {
    expect(decodePolyline(EXAMPLE)).toEqual([
      [-120.2, 38.5],
      [-120.95, 40.7],
      [-126.453, 43.252],
    ]);
    expect(decodePolyline('')).toEqual([]);
  });

  it('finds the box around a journey', () => {
    expect(journeyBounds(journey('07:30', 30, 0, 0))).toEqual([-126.453, 38.5, -120.2, 43.252]);
  });

  it('marks the selected journey and its walks', () => {
    const lines = journeyLines(
      [journey('07:30', 30, 0, 0), journey('07:40', 40, 0, 0)],
      1,
      '#666666',
    );
    expect(lines.features).toHaveLength(4);
    expect(lines.features.map((f) => f.properties)).toEqual([
      { selected: false, walk: true, color: '#666666' },
      { selected: false, walk: false, color: '#30D158' },
      { selected: true, walk: true, color: '#666666' },
      { selected: true, walk: false, color: '#30D158' },
    ]);
  });
});

describe('trip store', () => {
  const place = { id: 'W:1', name: 'Морска градина', address: '', lat: 43.2, lon: 27.93 };
  afterEach(() => useTrip.getState().clear());

  it('starts from the current location and swaps A and B', () => {
    const trip = useTrip.getState();
    expect(trip.from).toEqual({ kind: 'current' });
    trip.setEndpoint('to', { kind: 'place', place });
    useTrip.getState().swap();
    expect(useTrip.getState().from).toEqual({ kind: 'place', place });
    expect(useTrip.getState().to).toEqual({ kind: 'current' });
  });

  it('closes route details when anything changes', () => {
    useTrip.getState().setOpen(2);
    useTrip.getState().setSort('fastest');
    expect(useTrip.getState().open).toBeUndefined();
  });

  it('labels and locates the endpoints', () => {
    expect(endpointLabel({ kind: 'current' }, false, 'Current location')).toBeUndefined();
    expect(endpointLabel({ kind: 'current' }, true, 'Current location')).toBe('Current location');
    expect(endpointLabel({ kind: 'place', place }, false, 'x')).toBe('Морска градина');
    expect(endpointPoint({ kind: 'current' }, [27.9, 43.2])).toEqual({ lat: 43.2, lon: 27.9 });
    expect(endpointPoint({ kind: 'current' }, undefined)).toBeUndefined();
  });
});

describe('drawUpTo', () => {
  const line = (selected: boolean, coordinates: [number, number][]) => ({
    type: 'Feature' as const,
    id: String(Math.random()),
    properties: { selected, walk: false, color: '#000' },
    geometry: { type: 'LineString' as const, coordinates },
  });
  // Two legs on the equator, 1 and 3 units long, and a faint other route.
  const data = {
    type: 'FeatureCollection' as const,
    features: [
      line(true, [
        [0, 0],
        [1, 0],
      ]),
      line(true, [
        [1, 0],
        [4, 0],
      ]),
      line(false, [
        [0, 1],
        [4, 1],
      ]),
    ],
  };

  it('draws the selected legs in order, up to the share of their length', () => {
    const half = drawUpTo(data, 0.5);
    expect(half.features.map((f) => f.geometry.coordinates)).toEqual([
      [
        [0, 0],
        [1, 0],
      ],
      [
        [1, 0],
        [2, 0],
      ],
      [
        [0, 1],
        [4, 1],
      ],
    ]);
  });

  it('shows only the other routes at the start, and everything at the end', () => {
    expect(drawUpTo(data, 0).features).toHaveLength(1);
    expect(drawUpTo(data, 1)).toBe(data);
  });
});
