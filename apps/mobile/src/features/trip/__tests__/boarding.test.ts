import type { Journey, Leg } from '@loopi/api-client';

import type { LegPath } from '@/features/plan/trip-progress';

import { boardingQuestion } from '../boarding';

const at = (minute: number) =>
  Date.parse(`2026-12-08T07:${String(minute).padStart(2, '0')}:00.000Z`);
const leg = (mode: Leg['mode'], departs: number, arrives: number): Leg => ({
  mode,
  departure_time: new Date(at(departs)).toISOString(),
  arrival_time: new Date(at(arrives)).toISOString(),
  duration_seconds: (arrives - departs) * 60,
  distance_meters: 0,
  from: { name: 'A', lat: 0, lon: 0 },
  to: { name: 'B', lat: 0, lon: 0 },
  stops: [],
  geometry: '',
});

// Walk 0–5, bus 8–18, bus 20–30.
const legs = [leg('walk', 0, 5), leg('bus', 8, 18), leg('bus', 20, 30)];
const journey = { legs } as Journey;
// 400 m of walking, then 3 km and 2 km of riding.
const paths: LegPath[] = [
  { leg: legs[0]!, points: [], start: 0, length: 400 },
  { leg: legs[1]!, points: [], start: 400, length: 3000 },
  { leg: legs[2]!, points: [], start: 3400, length: 2000 },
];
const none = new Set<number>();

describe('boardingQuestion', () => {
  it('asks from a minute before the bus leaves until it arrives', () => {
    expect(boardingQuestion(journey, paths, at(6), undefined, none)).toBeUndefined();
    expect(boardingQuestion(journey, paths, at(7), undefined, none)?.index).toBe(1);
    expect(boardingQuestion(journey, paths, at(17), undefined, none)?.index).toBe(1);
    expect(boardingQuestion(journey, paths, at(19), undefined, none)?.index).toBe(2);
    expect(boardingQuestion(journey, paths, at(30), undefined, none)).toBeUndefined();
  });

  it('stops asking once the rider answered', () => {
    expect(boardingQuestion(journey, paths, at(9), undefined, new Set([1]))).toBeUndefined();
    expect(boardingQuestion(journey, paths, at(19), undefined, new Set([1]))?.index).toBe(2);
  });

  it('stops asking when the rider is moving along the ride', () => {
    // Still at the stop.
    expect(boardingQuestion(journey, paths, at(9), 450, none)?.index).toBe(1);
    // Well past it, on the bus.
    expect(boardingQuestion(journey, paths, at(9), 900, none)).toBeUndefined();
  });
});
