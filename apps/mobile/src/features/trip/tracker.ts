import type { Journey } from '@loopi/api-client';

import { usePreferences } from '@/core/preferences-store';
import {
  type LegPath,
  legPaths,
  scheduledDistance,
  snappedDistance,
  tripOver,
} from '@/features/plan/trip-progress';
import { useRiderPosition, useTrip } from '@/features/plan/trip-store';

import {
  dueAlerts,
  type RideStops,
  rideStops,
  type TripAlert,
  tripAlerts,
  upcomingAlerts,
} from './alerts';
import { startTripLocation, stopTripLocation } from './background';
import { markShown, resetLiveTrip, useLiveTrip } from './live-trip';
import { metersOffRoute, usablePosition, watchOffRoute } from './off-route';
import { allowNotifications, cancelAlert, scheduleAlert, showAlert } from './notifications';
import { type SimSpeed, simulate, simulatedNow } from './simulation';

/** A journey's paths and alerts, worked out once per journey. */
interface TripShape {
  paths: LegPath[];
  rides: RideStops[];
  alerts: TripAlert[];
}
const worked = new WeakMap<Journey, TripShape>();

export function tripShape(journey: Journey): TripShape {
  let shape = worked.get(journey);
  if (!shape) {
    const paths = legPaths(journey);
    shape = { paths, rides: rideStops(paths), alerts: tripAlerts(journey, paths) };
    worked.set(journey, shape);
  }
  return shape;
}

/** The trip's time: the real time, or the simulation's. */
export function tripNow(real: number): number {
  const sim = useLiveTrip.getState().simulation;
  return sim ? simulatedNow(sim, real) : real;
}

/**
 * How far along the trip the rider is, in metres, and whether that comes
 * from where they are (or a simulation) rather than the timetable.
 */
export function tripDistance(
  paths: LegPath[],
  now: number,
): { distance: number; located: boolean } {
  if (useLiveTrip.getState().simulation) {
    return { distance: scheduledDistance(paths, now), located: true };
  }
  // A weak or old fix doesn't place the rider: the timetable does, marked estimated.
  const position = usablePosition(useRiderPosition.getState(), now);
  const snapped = position ? snappedDistance(paths, position) : undefined;
  return snapped !== undefined
    ? { distance: snapped, located: true }
    : { distance: scheduledDistance(paths, now), located: false };
}

let running = false;

/**
 * Looks at the running trip: shows the alerts that are due and, at the
 * end, closes it with the arrival summary. Called on a timer while Loopi is
 * open and with each location update in the background.
 */
export async function checkTrip(real: number = Date.now()): Promise<void> {
  const trip = useTrip.getState().travelling;
  if (!trip || running) return;
  running = true;
  try {
    const now = tripNow(real);
    const { paths, alerts } = tripShape(trip.journey);
    const { distance, located } = tripDistance(paths, now);
    watchRoute(trip.journey, paths, real);
    const due = dueAlerts(
      alerts,
      now,
      located ? distance : undefined,
      useLiveTrip.getState().shown,
    );
    if (due.length > 0) {
      markShown(due.map((a) => a.key));
      const { scheduled } = useLiveTrip.getState();
      const quiet = !usePreferences.getState().tripAlerts;
      for (const alert of due) {
        const id = scheduled[alert.key];
        if (id) await cancelAlert(id).catch(() => undefined);
        if (!quiet) await showAlert(alert, trip.toLabel).catch(() => undefined);
      }
    }
    if (due.some((a) => a.kind === 'arrived') || tripOver(trip.journey, now)) {
      finishTrip(now);
    }
  } finally {
    running = false;
  }
}

/**
 * Keeps the off-route watch up to date (scope 6.5). Only from the trip's
 * departure, and never in a simulation, which follows the route by design.
 */
function watchRoute(journey: Journey, paths: LegPath[], real: number): void {
  const { simulation, offRoute } = useLiveTrip.getState();
  if (simulation || real < Date.parse(journey.departure_time)) return;
  const off = metersOffRoute(paths, usablePosition(useRiderPosition.getState(), real));
  const next = watchOffRoute(offRoute, off, real);
  if (next !== offRoute) useLiveTrip.setState({ offRoute: next });
}

/** Ends the trip at its destination and opens the arrival summary. */
export function finishTrip(at: number): void {
  const trip = useTrip.getState().travelling;
  if (!trip) return;
  useLiveTrip.setState({ arrival: { journey: trip.journey, toLabel: trip.toLabel, at } });
  useTrip.getState().endTrip();
}

async function cancelScheduled(): Promise<void> {
  const ids = Object.values(useLiveTrip.getState().scheduled);
  useLiveTrip.setState({ scheduled: {} });
  await Promise.all(ids.map((id) => cancelAlert(id).catch(() => undefined)));
}

/**
 * When a trip starts: schedules its alerts by the timetable, so they come
 * even if Loopi is closed, and follows the rider with the screen locked.
 */
export async function startTracking(): Promise<void> {
  const trip = useTrip.getState().travelling;
  if (!trip) return;
  resetLiveTrip();
  if (usePreferences.getState().tripAlerts && (await allowNotifications().catch(() => false))) {
    const scheduled: Record<string, string> = {};
    for (const alert of upcomingAlerts(tripShape(trip.journey).alerts, Date.now())) {
      const id = await scheduleAlert(alert, trip.toLabel).catch(() => undefined);
      if (id) scheduled[alert.key] = id;
    }
    // The trip may have ended while the alerts were being scheduled.
    if (useTrip.getState().travelling === trip) useLiveTrip.setState({ scheduled });
    else await Promise.all(Object.values(scheduled).map((id) => cancelAlert(id)));
  }
  if (useTrip.getState().travelling === trip) await startTripLocation();
}

/** When a trip ends: no more alerts and no more location in the background. */
export async function stopTracking(): Promise<void> {
  await cancelScheduled();
  useLiveTrip.setState({ simulation: undefined });
  await stopTripLocation();
}

/**
 * Replays the trip at `speed` (developer builds), or stops replaying with
 * `undefined`. Timetable alerts are cancelled: the simulation shows its own.
 */
export async function setSimulation(speed: SimSpeed | undefined): Promise<void> {
  const trip = useTrip.getState().travelling;
  if (!trip) return;
  const current = useLiveTrip.getState().simulation;
  if (!speed) {
    useLiveTrip.setState({ simulation: undefined });
    return;
  }
  if (!current) {
    await cancelScheduled();
    // Start over, so every alert plays.
    useLiveTrip.setState({ shown: new Set() });
  }
  useLiveTrip.setState({
    simulation: simulate(trip.journey.departure_time, speed, Date.now(), current),
  });
}
