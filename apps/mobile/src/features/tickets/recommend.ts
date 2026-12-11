import type { Product } from '@loopi/api-client';

import { DELAY_BUFFER_MINUTES, bestProduct } from './tickets';

/**
 * One stretch of riding: from the first boarding to the last alighting, in
 * minutes on any shared clock. The engine adds the delay buffer.
 */
export interface TravelWindow {
  start: number;
  end: number;
}

/** Why the recommended tickets won (project-scope.md, section 6.4, rule 4). */
export type RecommendationReason =
  /** Nothing to buy: the rider's own ticket lasts every window and nobody else rides. */
  | { kind: 'covered' }
  /** The cheapest ticket that covers it, with nothing cheaper to compare. */
  | { kind: 'cheapest' }
  /** A cheaper ticket exists but runs out before the ride ends. */
  | { kind: 'tooShort'; shorter: Product }
  /** Cheaper than the obvious other choice by this much. */
  | { kind: 'saves'; savingCents: number; over: Product[] };

export interface Recommendation {
  /** The tickets each paying rider needs, in the order they're used. */
  tickets: Product[];
  /** Riders who need these tickets: those not covered already. */
  payingRiders: number;
  totalCents: number;
  reason: RecommendationReason;
}

/** A way to cover every window: one ticket per run of consecutive windows. */
interface Plan {
  tickets: Product[];
  cents: number;
  minutes: number;
}

const plan = (tickets: Product[]): Plan => ({
  tickets,
  cents: tickets.reduce((sum, p) => sum + p.price_cents, 0),
  minutes: tickets.reduce((sum, p) => sum + p.duration_minutes, 0),
});

/** Cheaper first; on equal price fewer tickets, then longer validity (rule 3). */
const better = (a: Plan, b: Plan) =>
  a.cents - b.cents || a.tickets.length - b.tickets.length || b.minutes - a.minutes;

const sameTickets = (a: Plan, b: Plan) =>
  a.tickets.length === b.tickets.length && a.tickets.every((p, i) => p.code === b.tickets[i]!.code);

/**
 * Every way to split the windows into runs of consecutive windows, each run
 * on one ticket. A ticket starts when its first ride boards and must last
 * until its last ride ends; the next run starts after it, since one ticket
 * runs at a time for the rider (section 6.1). Runs no ticket lasts are left
 * out, so a plan may be missing.
 */
function plans(products: Product[], windows: TravelWindow[], riders: number): Plan[] {
  const found: Plan[] = [];
  const walk = (from: number, chosen: Product[]) => {
    if (from === windows.length) {
      found.push(plan(chosen));
      return;
    }
    for (let to = from; to < windows.length; to++) {
      const span = windows[to]!.end + DELAY_BUFFER_MINUTES - windows[from]!.start;
      const product = bestProduct(products, span, riders);
      if (product) walk(to + 1, [...chosen, product]);
    }
  };
  walk(0, []);
  return found.sort(better);
}

/**
 * The best tickets for a day's riding (project-scope.md, section 6.4):
 * the cheapest set that covers every travel window, for each rider not
 * covered already, with a one-line reason.
 *
 * `heldUntil` is when the rider's own active ticket ends, on the windows'
 * clock. When it lasts every window, the rider costs nothing (rule 1);
 * otherwise the rider pays like everyone else. Passes count only when one
 * rider pays, since week and month tickets are personal.
 */
export function recommend(
  products: Product[],
  windows: TravelWindow[],
  riders: number,
  heldUntil?: number,
): Recommendation | undefined {
  if (windows.length === 0 || riders < 1) return undefined;
  const sorted = [...windows].sort((a, b) => a.start - b.start);
  const lastEnd = Math.max(...sorted.map((w) => w.end)) + DELAY_BUFFER_MINUTES;
  const riderCovered = heldUntil !== undefined && heldUntil >= lastEnd;
  const paying = riders - (riderCovered ? 1 : 0);
  if (paying === 0) {
    return { tickets: [], payingRiders: 0, totalCents: 0, reason: { kind: 'covered' } };
  }

  const options = plans(products, sorted, paying);
  const best = options[0];
  if (!best) return undefined;
  const result = (reason: RecommendationReason): Recommendation => ({
    tickets: best.tickets,
    payingRiders: paying,
    totalCents: best.cents * paying,
    reason,
  });

  if (sorted.length === 1) {
    const chosen = best.tickets[0]!;
    // The longest of the cheaper tickets that don't last: "1 hour is too short".
    const shorter = products
      .filter(
        (p) =>
          p.price_cents < chosen.price_cents &&
          (paying === 1 || p.group) &&
          p.duration_minutes < chosen.duration_minutes,
      )
      .sort((a, b) => b.duration_minutes - a.duration_minutes)[0];
    return result(shorter ? { kind: 'tooShort', shorter } : { kind: 'cheapest' });
  }

  // Compare with the obvious other choice: a ticket per ride, or one for
  // everything, whichever the winner isn't (and the cheaper if it's neither).
  const perRide = options.find((p) => p.tickets.length === sorted.length);
  const oneTicket = options.find((p) => p.tickets.length === 1);
  const other = [perRide, oneTicket]
    .filter((p): p is Plan => p !== undefined && !sameTickets(p, best))
    .sort(better)[0];
  if (!other || other.cents <= best.cents) return result({ kind: 'cheapest' });
  return result({
    kind: 'saves',
    savingCents: (other.cents - best.cents) * paying,
    over: other.tickets,
  });
}

/**
 * A journey's travel window on a clock of whole minutes: from its first
 * boarding to its last alighting. Undefined for a walk.
 */
export function journeyWindow(journey: {
  legs: { mode: string; departure_time: string; arrival_time: string }[];
}): TravelWindow | undefined {
  const rides = journey.legs.filter((leg) => leg.mode !== 'walk');
  const first = rides[0];
  const last = rides.at(-1);
  if (!first || !last) return undefined;
  return {
    start: Math.floor(Date.parse(first.departure_time) / 60_000),
    end: Math.ceil(Date.parse(last.arrival_time) / 60_000),
  };
}
