/** What the Best rule looks at in a journey. */
export interface Rankable {
  /**
   * The lower, the better, in milliseconds: when it arrives. For someone who has to be there by a time, how long
   * before that they have to leave: minus its departure.
   */
  time: number;
  /** From door to door, in milliseconds. */
  duration: number;
  transfers: number;
  /** Metres walked. */
  walkDistance: number;
}

const graceMs = 5 * 60_000;
const walkSavingM = 300;

/** By time. Of two that arrive together, the one that leaves later is better: nobody likes to wait on the way. */
const compare = (a: Rankable, b: Rankable) => a.time - b.time || a.duration - b.duration;

/**
 * The most convenient journey: the earliest arrival, unless one arriving up to 5 minutes later has fewer changes or at
 * least 300 m less walking. Of those, the earliest to arrive wins. For arriving by a time, the same with the latest
 * departure and one that leaves up to 5 minutes earlier.
 * Returns the index of the best journey, or -1 for none.
 */
export function bestJourneyIndex(journeys: readonly Rankable[]): number {
  let earliest = -1;
  journeys.forEach((j, i) => {
    if (earliest < 0 || compare(j, journeys[earliest]!) < 0) earliest = i;
  });
  if (earliest < 0) return -1;
  const e = journeys[earliest]!;

  let best = earliest;
  journeys.forEach((j, i) => {
    if (i === earliest || j.time > e.time + graceMs) return;
    const easier = j.transfers < e.transfers || j.walkDistance <= e.walkDistance - walkSavingM;
    if (!easier) return;
    if (best === earliest || compare(j, journeys[best]!) < 0) best = i;
  });
  return best;
}

/** The journeys with the best one first, the rest by time. */
export function inBestOrder<T extends Rankable>(journeys: readonly T[]): T[] {
  const best = bestJourneyIndex(journeys);
  if (best < 0) return [];
  const rest = journeys.filter((_, i) => i !== best).sort(compare);
  return [journeys[best]!, ...rest];
}
