import { distance } from '../common/geo';
import { Locale } from '../users/user.dto';
import { type FeedName, feedName } from './feed-names';
import type { PlannerPattern, PlannerStop, PlannerTrip } from './trip-planner';

/** A line's patterns that run the same way, led by the one most trips use. */
export interface Direction {
  /** 0 is the way the line's busiest pattern runs, 1 the way back. */
  id: 0 | 1;
  /** The pattern whose stops the schedule shows. */
  main: PlannerPattern;
  /** Every pattern code in this direction, `main` included. */
  codes: string[];
}

const busiest = (patterns: PlannerPattern[]): PlannerPattern | undefined =>
  [...patterns].sort((a, b) => b.trips - a.trips || b.stops.length - a.stops.length)[0];

/**
 * Splits a line's patterns into its two directions. The feeds have no
 * direction IDs and up to 16 variants a line (short turns, depot runs), so a
 * pattern goes the busiest pattern's way when it starts nearer that
 * pattern's start than its end. A line that only loops has one direction.
 */
export function splitDirections(patterns: PlannerPattern[]): Direction[] {
  const usable = patterns.filter((p) => p.stops.length >= 2);
  const lead = busiest(usable);
  if (!lead) return [];
  const start = lead.stops[0]!;
  const end = lead.stops[lead.stops.length - 1]!;
  const sameWay = (p: PlannerPattern) => {
    const first = p.stops[0]!;
    const last = p.stops[p.stops.length - 1]!;
    // Compare both ends, so a short turn that starts mid-route still sorts right.
    return (
      distance(first, start) + distance(last, end) <= distance(first, end) + distance(last, start)
    );
  };
  const ways = [usable.filter(sameWay), usable.filter((p) => !sameWay(p))];
  return ways.flatMap((group, i) => {
    const main = busiest(group);
    return main ? [{ id: i as 0 | 1, main, codes: group.map((p) => p.code) }] : [];
  });
}

/** The first and last stop of a line's main route; for a loop, its start and the farthest stop. */
export function routeEnds(stops: PlannerStop[]): { from: PlannerStop; to: PlannerStop } {
  const from = stops[0]!;
  const last = stops[stops.length - 1]!;
  if (feedName(last, Locale.Bg) !== feedName(from, Locale.Bg)) return { from, to: last };
  const farthest = stops.reduce((a, b) => (distance(from, b) > distance(from, a) ? b : a));
  return { from, to: farthest };
}

/**
 * The line's two ends from a long name such as "ЖП Гара - Елпром / Railway
 * Station - Elprom". Undefined when it doesn't split.
 */
export function namedEnds(longName: string): { from: FeedName; to: FeedName } | undefined {
  // Each language's parts, split at a dash with a space on at least one side:
  // "Пив.завод" and "Х.Димитър" keep theirs.
  const languages = longName.split('/').map((name) =>
    name
      .split(/\s+-\s*|\s*-\s+/)
      .map((p) => p.trim())
      .filter(Boolean),
  );
  if (languages[0]!.length < 2) return undefined;
  const whole = languages.filter((parts) => parts.length >= 2);
  return {
    from: { name: whole.map((parts) => parts[0]).join(' / ') },
    to: { name: whole.map((parts) => parts[parts.length - 1]).join(' / ') },
  };
}

/**
 * When a trip is at each stop of a route, in the route's order. Undefined where
 * it doesn't stop: a short turn starts later or ends sooner. A route that loops
 * has a stop twice, so the trip's own order decides which one it is.
 */
export function timesAlong(stops: PlannerStop[], trip: PlannerTrip): (Date | undefined)[] {
  const times: (Date | undefined)[] = stops.map(() => undefined);
  let from = 0;
  for (const call of trip.calls) {
    const index = stops.findIndex((s, i) => i >= from && s.id === call.stopId);
    if (index < 0) continue;
    times[index] = call.at;
    from = index + 1;
  }
  return times;
}

/** The usual minutes between departures (the median gap), or null for fewer than two. */
export function usualGap(times: Date[]): number | null {
  if (times.length < 2) return null;
  const sorted = times.map((t) => t.getTime()).sort((a, b) => a - b);
  const gaps = sorted.slice(1).map((t, i) => (t - sorted[i]!) / 60_000);
  gaps.sort((a, b) => a - b);
  const mid = Math.floor(gaps.length / 2);
  const median = gaps.length % 2 ? gaps[mid]! : (gaps[mid - 1]! + gaps[mid]!) / 2;
  return Math.max(1, Math.round(median));
}
