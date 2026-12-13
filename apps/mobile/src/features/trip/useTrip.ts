import { useEffect } from 'react';

import { useRiderPosition, useTrip } from '@/features/plan/trip-store';
import { useNow } from '@/features/wallet/useWallet';

import { nextStop } from './alerts';
import { boardingQuestion } from './boarding';
import { useLiveTrip } from './live-trip';
import { metersOffRoute, offerNewRoute, usablePosition } from './off-route';
import { simulatedNow } from './simulation';
import { checkTrip, startTracking, stopTracking, tripDistance, tripShape } from './tracker';

/**
 * Runs the trip while Loopi is open, on every tab: starts and stops the
 * tracking with the trip and checks it on a timer (every second in a
 * simulation, every five seconds otherwise).
 */
export function useTripTracking(): void {
  const travelling = useTrip((s) => s.travelling);
  const simulated = useLiveTrip((s) => s.simulation !== undefined);

  useEffect(() => {
    if (!travelling) return;
    void startTracking();
    return () => void stopTracking();
  }, [travelling]);

  useEffect(() => {
    if (!travelling) return;
    void checkTrip();
    const id = setInterval(() => void checkTrip(), simulated ? 1000 : 5000);
    return () => clearInterval(id);
  }, [travelling, simulated]);
}

/** Where the running trip is now, for its card, map and bar; undefined without a trip. */
export function useTripProgress() {
  const travelling = useTrip((s) => s.travelling);
  const simulation = useLiveTrip((s) => s.simulation);
  const boarded = useLiveTrip((s) => s.boarded);
  const offRoute = useLiveTrip((s) => s.offRoute);
  // Re-renders as the rider moves.
  useRiderPosition((s) => s.position);
  const real = useNow(simulation ? 1000 : 5000);
  if (!travelling) return undefined;
  const now = simulation ? simulatedNow(simulation, real) : real;
  const { paths, rides } = tripShape(travelling.journey);
  const { distance, located } = tripDistance(paths, now);
  const offered = !simulation && offerNewRoute(offRoute, real);
  const meters = offered
    ? metersOffRoute(paths, usablePosition(useRiderPosition.getState(), real))
    : undefined;
  return {
    ...travelling,
    now,
    paths,
    distance,
    /** False when the position is a timetable estimate. */
    located,
    next: nextStop(rides, distance),
    /** The ride to ask "Did you get on?" about, if any. */
    boarding: boardingQuestion(
      travelling.journey,
      paths,
      now,
      located ? distance : undefined,
      boarded,
    ),
    /** Off the route long enough to offer a new plan: how far away, in metres. */
    offRoute: offered ? { meters: Math.round(meters ?? 0) } : undefined,
    simulation,
  };
}
