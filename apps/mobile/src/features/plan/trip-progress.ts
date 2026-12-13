import type { Journey, Leg } from '@loopi/api-client';

import { decodePolyline } from './journeys';
import { lineColor } from './line-colors';
import type { LngLat } from './map-view';

const METERS_PER_DEGREE = 111_320;
/** Farther than this from the route, the rider's position doesn't move the trip along. */
export const SNAP_METERS = 150;
/** A trip ends by itself this long after its arrival time. */
export const TRIP_END_GRACE_MS = 60_000;

/** One leg's path on the map, with its length and where it starts along the trip, in metres. */
export interface LegPath {
  leg: Leg;
  points: LngLat[];
  start: number;
  length: number;
}

/** x and y in metres around a latitude: good enough across a city. */
function toLocal(p: LngLat, lat: number): [number, number] {
  return [p[0] * METERS_PER_DEGREE * Math.cos((lat * Math.PI) / 180), p[1] * METERS_PER_DEGREE];
}

/** Metres between two points. */
export function meters(a: LngLat, b: LngLat): number {
  const lat = (a[1] + b[1]) / 2;
  const [ax, ay] = toLocal(a, lat);
  const [bx, by] = toLocal(b, lat);
  return Math.hypot(bx - ax, by - ay);
}

function pathLength(points: LngLat[]): number {
  let sum = 0;
  for (let i = 1; i < points.length; i++) sum += meters(points[i - 1]!, points[i]!);
  return sum;
}

/** The journey's legs as paths, end to end. */
export function legPaths(journey: Journey): LegPath[] {
  let start = 0;
  return journey.legs.map((leg) => {
    const points = decodePolyline(leg.geometry);
    const length = pathLength(points);
    const path = { leg, points, start, length };
    start += length;
    return path;
  });
}

const total = (paths: LegPath[]) => paths.reduce((sum, p) => sum + p.length, 0);

/**
 * How far along the trip the timetable says the rider is at `now`, in
 * metres: waiting at a leg's start until it departs, then moving evenly to
 * its end.
 */
export function scheduledDistance(paths: LegPath[], now: number): number {
  for (const p of paths) {
    const departs = Date.parse(p.leg.departure_time);
    const arrives = Date.parse(p.leg.arrival_time);
    if (now < departs) return p.start;
    if (now < arrives) return p.start + (p.length * (now - departs)) / (arrives - departs);
  }
  return total(paths);
}

/**
 * The nearest point of the route to `position`: how far away the rider is
 * (`off`, metres) and how far along the route that point is (`along`).
 */
export function nearestOnRoute(
  paths: LegPath[],
  position: LngLat,
): { off: number; along: number } | undefined {
  const lat = position[1];
  const [px, py] = toLocal(position, lat);
  let best: { off: number; along: number } | undefined;
  for (const p of paths) {
    let along = p.start;
    for (let i = 1; i < p.points.length; i++) {
      const a = p.points[i - 1]!;
      const b = p.points[i]!;
      const [ax, ay] = toLocal(a, lat);
      const [bx, by] = toLocal(b, lat);
      const dx = bx - ax;
      const dy = by - ay;
      const length = Math.hypot(dx, dy);
      const t =
        length === 0
          ? 0
          : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length ** 2));
      const off = Math.hypot(ax + dx * t - px, ay + dy * t - py);
      if (!best || off < best.off) best = { off, along: along + length * t };
      along += length;
    }
  }
  return best;
}

/** How far along the route the rider is, when they're within 150 m of it. */
export function snappedDistance(paths: LegPath[], position: LngLat): number | undefined {
  const best = nearestOnRoute(paths, position);
  return best && best.off <= SNAP_METERS ? best.along : undefined;
}

/** A path cut `at` metres from its start: the part before, the part after and the point between. */
function cut(points: LngLat[], at: number): { before: LngLat[]; after: LngLat[]; point: LngLat } {
  if (points.length === 0) return { before: [], after: [], point: [0, 0] };
  let left = Math.max(0, at);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const length = meters(a, b);
    if (length >= left) {
      const t = length === 0 ? 0 : left / length;
      const point: LngLat = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      return { before: [...points.slice(0, i), point], after: [point, ...points.slice(i)], point };
    }
    left -= length;
  }
  const last = points.at(-1)!;
  return { before: points, after: [], point: last };
}

type Part = 'done' | 'walk' | 'ride';

/**
 * The trip on the map, split where the rider is: the travelled part as one
 * grey line, the rest in its lines' colours with dotted walks, and a point
 * where the rider is, in the colour of the leg they're on.
 */
export function tripLines(paths: LegPath[], distance: number, walkColor: string) {
  const features: (
    | {
        type: 'Feature';
        id: string;
        properties: { part: Part; color: string };
        geometry: { type: 'LineString'; coordinates: LngLat[] };
      }
    | {
        type: 'Feature';
        id: string;
        properties: { part: 'here'; color: string };
        geometry: { type: 'Point'; coordinates: LngLat };
      }
  )[] = [];
  let here: { point: LngLat; color: string } | undefined;
  paths.forEach((p, i) => {
    const walk = p.leg.mode === 'walk';
    const color = p.leg.line ? lineColor(p.leg.line.color).color : walkColor;
    const line = (part: Part, coordinates: LngLat[]) => {
      if (coordinates.length >= 2) {
        features.push({
          type: 'Feature',
          id: `${i}-${part}`,
          properties: { part, color },
          geometry: { type: 'LineString', coordinates },
        });
      }
    };
    const into = distance - p.start;
    const { before, after, point } = cut(p.points, into);
    if (into > 0) line('done', into >= p.length ? p.points : before);
    if (into < p.length) line(walk ? 'walk' : 'ride', into <= 0 ? p.points : after);
    const onThisLeg =
      distance >= p.start && (distance < p.start + p.length || i === paths.length - 1);
    if (!here && onThisLeg && p.points.length > 0) here = { point, color };
  });
  if (here) {
    features.push({
      type: 'Feature',
      id: 'here',
      properties: { part: 'here', color: here.color },
      geometry: { type: 'Point', coordinates: here.point },
    });
  }
  return { type: 'FeatureCollection' as const, features };
}

/** What the rider does now, for the top card. Stop names are null where the leg has none. */
export type TripStep =
  | { kind: 'walk'; to: string | null; last: boolean; minutes: number }
  | { kind: 'board'; leg: Leg; stop: string | null; departs: string; minutes: number }
  | { kind: 'ride'; leg: Leg; stop: string | null; minutes: number }
  | { kind: 'arrived' };

const minutesUntil = (iso: string, now: number) =>
  Math.max(0, Math.ceil((Date.parse(iso) - now) / 60_000));

/** The current step of the trip by the timetable. */
export function currentStep(journey: Journey, now: number): TripStep {
  for (const [i, leg] of journey.legs.entries()) {
    if (now >= Date.parse(leg.arrival_time)) continue;
    if (leg.mode === 'walk') {
      return {
        kind: 'walk',
        to: leg.to.name,
        last: i === journey.legs.length - 1,
        minutes: minutesUntil(leg.arrival_time, now),
      };
    }
    if (now < Date.parse(leg.departure_time)) {
      return {
        kind: 'board',
        leg,
        stop: leg.from.name,
        departs: leg.departure_time,
        minutes: minutesUntil(leg.departure_time, now),
      };
    }
    return { kind: 'ride', leg, stop: leg.to.name, minutes: minutesUntil(leg.arrival_time, now) };
  }
  return { kind: 'arrived' };
}

/** Whether a trip is over: a minute past its arrival. */
export function tripOver(journey: Journey, now: number): boolean {
  return now > Date.parse(journey.arrival_time) + TRIP_END_GRACE_MS;
}
