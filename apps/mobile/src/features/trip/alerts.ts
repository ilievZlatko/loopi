import type { Journey, Leg } from '@loopi/api-client';

import type { LngLat } from '@/features/plan/map-view';
import { type LegPath, snappedDistance } from '@/features/plan/trip-progress';

/** "Your bus is due" comes this long before a ride leaves. */
export const BUS_DUE_MS = 2 * 60_000;
/** Within this of the end, by position, the rider has arrived. */
export const ARRIVED_METERS = 40;

/** A stop on a ride, as metres along the whole trip. */
export interface StopMark {
  name: string | null;
  at: number;
}

/** A ride leg's stops in order, the stop to get off at last. */
export interface RideStops {
  leg: Leg;
  /** The leg's index in the journey. */
  index: number;
  start: number;
  end: number;
  stops: StopMark[];
}

/**
 * Where each ride's stops fall along the trip. A stop is placed where it
 * meets the ride's own path; one that can't be placed is left out.
 */
export function rideStops(paths: LegPath[]): RideStops[] {
  const rides: RideStops[] = [];
  paths.forEach((p, index) => {
    if (p.leg.mode === 'walk') return;
    const own = [{ ...p, start: 0 }];
    const marks: StopMark[] = [];
    for (const stop of p.leg.stops) {
      const along = snappedDistance(own, [stop.lon, stop.lat] as LngLat);
      if (along !== undefined && along > 0 && along < p.length) {
        marks.push({ name: stop.name, at: p.start + along });
      }
    }
    marks.sort((a, b) => a.at - b.at);
    marks.push({ name: p.leg.to.name, at: p.start + p.length });
    rides.push({ leg: p.leg, index, start: p.start, end: p.start + p.length, stops: marks });
  });
  return rides;
}

/** The next stop on the ride the rider is on, and how many stops until they get off. */
export interface NextStop {
  leg: Leg;
  name: string | null;
  /** 1 when the next stop is the one to get off at. */
  stopsLeft: number;
}

export function nextStop(rides: RideStops[], distance: number): NextStop | undefined {
  const ride = rides.find((r) => distance >= r.start && distance < r.end);
  if (!ride) return undefined;
  const ahead = ride.stops.filter((s) => s.at > distance);
  const next = ahead[0];
  if (!next) return undefined;
  return { leg: ride.leg, name: next.name, stopsLeft: ahead.length };
}

export type AlertKind = 'busDue' | 'getOffNext' | 'arrived';

/** One alert of a trip: a kind, the leg it is about, and when the timetable says it's due. */
export interface TripAlert {
  /** Stable within a trip, so each alert is shown once. */
  key: string;
  kind: AlertKind;
  leg?: Leg;
  /** The stop it names: where to board or get off. */
  stop: string | null;
  /** When it's due by the timetable, in ms. */
  due: number;
  /** For the position check: due once the rider is this far along, in metres. */
  from?: number;
  /** Too late to be any use after this time, in ms. */
  until?: number;
  /** Too late once the rider is this far along, in metres. */
  past?: number;
}

/** The time the timetable puts a ride at `at` metres along the trip. */
function timeAt(ride: RideStops, at: number): number {
  const departs = Date.parse(ride.leg.departure_time);
  const arrives = Date.parse(ride.leg.arrival_time);
  const length = ride.end - ride.start;
  if (length <= 0) return arrives;
  return departs + ((at - ride.start) / length) * (arrives - departs);
}

/**
 * The trip's alerts: "bus due" before each ride, "get off next" as the ride
 * leaves the stop before the rider's, and "arrived" at the end.
 */
export function tripAlerts(journey: Journey, paths: LegPath[]): TripAlert[] {
  const rides = rideStops(paths);
  const alerts: TripAlert[] = [];
  for (const ride of rides) {
    alerts.push({
      key: `busDue-${ride.index}`,
      kind: 'busDue',
      leg: ride.leg,
      stop: ride.leg.from.name,
      due: Date.parse(ride.leg.departure_time) - BUS_DUE_MS,
      until: Date.parse(ride.leg.departure_time),
    });
    // As the vehicle leaves the stop before the rider's; with no stop
    // between, a minute before it arrives.
    const before = ride.stops.at(-2);
    const arrives = Date.parse(ride.leg.arrival_time);
    alerts.push({
      key: `getOff-${ride.index}`,
      kind: 'getOffNext',
      leg: ride.leg,
      stop: ride.leg.to.name,
      due: before ? timeAt(ride, before.at) : arrives - 60_000,
      from: before?.at,
      past: ride.end,
    });
  }
  const total = paths.reduce((sum, p) => sum + p.length, 0);
  alerts.push({
    key: 'arrived',
    kind: 'arrived',
    stop: null,
    due: Date.parse(journey.arrival_time),
    from: Math.max(0, total - ARRIVED_METERS),
  });
  return alerts;
}

/**
 * The alerts due now that haven't been shown: by the clock, or sooner by
 * the rider's position when it is known. "Bus due" only goes by the clock,
 * since the rider waits in one place.
 */
export function dueAlerts(
  alerts: TripAlert[],
  now: number,
  distance: number | undefined,
  shown: ReadonlySet<string>,
): TripAlert[] {
  return alerts.filter((a) => {
    if (shown.has(a.key)) return false;
    if (a.until !== undefined && now >= a.until) return false;
    if (a.past !== undefined && distance !== undefined && distance >= a.past) return false;
    if (now >= a.due) return true;
    return distance !== undefined && a.from !== undefined && distance >= a.from;
  });
}

/** Alerts still ahead of `now`, for scheduling: past ones would only fire late. */
export function upcomingAlerts(alerts: TripAlert[], now: number): TripAlert[] {
  return alerts.filter((a) => a.due > now && (a.until === undefined || a.until > now));
}
