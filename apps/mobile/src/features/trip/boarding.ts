import type { Journey, Leg } from '@loopi/api-client';

import { type LegPath, SNAP_METERS } from '@/features/plan/trip-progress';

/** How long before a ride leaves Loopi asks whether the rider got on. */
export const ASK_BEFORE_MS = 60_000;

/** The ride to ask "Did you get on?" about. */
export interface BoardingQuestion {
  /** The leg's place in the journey. */
  index: number;
  leg: Leg;
}

/**
 * The ride the rider should confirm: from a minute before it leaves until it
 * arrives, unless they've answered, or their position (`distance`, metres
 * along the trip; undefined without one) shows them moving along it.
 */
export function boardingQuestion(
  journey: Journey,
  paths: readonly LegPath[],
  now: number,
  distance: number | undefined,
  boarded: ReadonlySet<number>,
): BoardingQuestion | undefined {
  for (const [index, leg] of journey.legs.entries()) {
    if (leg.mode === 'walk' || boarded.has(index)) continue;
    const departs = Date.parse(leg.departure_time);
    const arrives = Date.parse(leg.arrival_time);
    if (now < departs - ASK_BEFORE_MS || now >= arrives) continue;
    const path = paths[index];
    if (distance !== undefined && path && distance > path.start + SNAP_METERS) continue;
    return { index, leg };
  }
  return undefined;
}
