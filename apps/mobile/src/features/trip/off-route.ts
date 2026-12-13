import type { LngLat } from '@/features/plan/map-view';
import { type LegPath, nearestOnRoute, SNAP_METERS } from '@/features/plan/trip-progress';

/** Farther than this from the route counts as off it (scope 6.5). */
export const OFF_ROUTE_METERS = SNAP_METERS;
/** Off the route this long before a new plan is offered (scope 6.5). */
export const OFF_ROUTE_MS = 60_000;
/** A fix less sure than this (its accuracy radius, metres) is too weak to place the rider. */
export const WEAK_FIX_METERS = 75;
/** A fix older than this no longer says where the rider is. */
export const STALE_FIX_MS = 30_000;

export interface Fix {
  position?: LngLat;
  /** Metres; unknown means the phone didn't say (a simulator, an older fix). */
  accuracy?: number;
  /** When it was taken, in ms. */
  at?: number;
}

/**
 * The position, when it is good enough to place the rider: recent and
 * sure enough. Otherwise the trip goes by the timetable, marked estimated.
 */
export function usablePosition(fix: Fix, now: number): LngLat | undefined {
  if (!fix.position) return undefined;
  if (fix.accuracy !== undefined && fix.accuracy > WEAK_FIX_METERS) return undefined;
  if (fix.at !== undefined && now - fix.at > STALE_FIX_MS) return undefined;
  return fix.position;
}

/** How far the rider is from the route, in metres, by a usable fix. */
export function metersOffRoute(paths: LegPath[], position: LngLat | undefined): number | undefined {
  return position ? nearestOnRoute(paths, position)?.off : undefined;
}

/** Watching for the rider leaving the route. */
export interface OffRouteWatch {
  /** Since when they've been off it, in ms; unset while on it. */
  since?: number;
  /** They said "Keep going": not asked again until they're back on the route. */
  dismissed: boolean;
}

export const ON_ROUTE: OffRouteWatch = { dismissed: false };

/**
 * The watch after a check: off the route starts (or keeps) the clock, back
 * on it starts over. Without a usable fix nothing changes, so weak GPS
 * neither raises nor clears it.
 */
export function watchOffRoute(
  watch: OffRouteWatch,
  off: number | undefined,
  now: number,
): OffRouteWatch {
  if (off === undefined) return watch;
  if (off <= OFF_ROUTE_METERS)
    return watch.since === undefined && !watch.dismissed ? watch : ON_ROUTE;
  return watch.since === undefined ? { ...watch, since: now } : watch;
}

/** Whether to offer a new plan now: off the route long enough, and not waved away. */
export function offerNewRoute(watch: OffRouteWatch, now: number): boolean {
  return !watch.dismissed && watch.since !== undefined && now - watch.since >= OFF_ROUTE_MS;
}
