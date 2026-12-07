/** What the Best rule looks at in a journey. */
export interface Rankable {
  /** Arrival, in milliseconds since the epoch. */
  arrival: number;
  transfers: number;
  /** Metres walked. */
  walkDistance: number;
}

const graceMs = 5 * 60_000;
const walkSavingM = 300;

/**
 * The most convenient journey (project-scope.md, section 6.3): the earliest
 * arrival, unless one arriving up to 5 minutes later has fewer changes or at
 * least 300 m less walking. Of those, the earliest to arrive wins.
 * Returns the index of the best journey, or -1 for none.
 */
export function bestJourneyIndex(journeys: readonly Rankable[]): number {
  let earliest = -1;
  journeys.forEach((j, i) => {
    if (earliest < 0 || j.arrival < journeys[earliest]!.arrival) earliest = i;
  });
  if (earliest < 0) return -1;
  const e = journeys[earliest]!;

  let best = earliest;
  journeys.forEach((j, i) => {
    if (i === earliest || j.arrival > e.arrival + graceMs) return;
    const easier = j.transfers < e.transfers || j.walkDistance <= e.walkDistance - walkSavingM;
    if (!easier) return;
    if (best === earliest || j.arrival < journeys[best]!.arrival) best = i;
  });
  return best;
}

/** The journeys with the best one first, the rest by arrival. */
export function inBestOrder<T extends Rankable>(journeys: readonly T[]): T[] {
  const best = bestJourneyIndex(journeys);
  if (best < 0) return [];
  const rest = journeys.filter((_, i) => i !== best).sort((a, b) => a.arrival - b.arrival);
  return [journeys[best]!, ...rest];
}
