import type { CityId } from '../cities/cities';

/** What a source said at one moment. */
export interface Published<T> {
  /** When the source made it, not when we read it. */
  at: Date;
  items: T[];
}

/** A trip the city expects to run, or that is running. */
export interface LiveTrip {
  /** Ids are the timetable's, with their city: `sofia:A72-…`. */
  id: string;
  lineId: string;
  /** When the source last worked it out. */
  updatedAt: Date;
  cancelled: boolean;
  /**
   * Every stop still ahead, in order: one that is missing has been passed or
   * is left out this time. `at` is null where the source gives no time.
   */
  calls: { stopId: string; at: Date | null }[];
}

export interface LiveVehicle {
  id: string;
  tripId: string;
  lineId: string;
  lat: number;
  lon: number;
  /** When the vehicle itself reported the position. */
  seenAt: Date;
}

export enum AlertEffect {
  NoService = 'no_service',
  ReducedService = 'reduced_service',
  Delays = 'delays',
  Detour = 'detour',
  StopMoved = 'stop_moved',
  ExtraService = 'extra_service',
  ModifiedService = 'modified_service',
  Other = 'other',
}

export interface LiveAlert {
  /** Stays the same while the notice does. */
  id: string;
  effect: AlertEffect;
  lineIds: string[];
  stopIds: string[];
  /** When it applies, null on a side that is open. No periods: always. */
  periods: { start: Date | null; end: Date | null }[];
  /** Plain text by language, such as `bg` and `en`. */
  texts: Map<string, string>;
  /** Web pages by language. */
  links: Map<string, string>;
}

/**
 * One city's live data. Each source has its own adapter, which checks
 * everything it reads: a feed is untrusted input. A call that fails throws.
 */
export abstract class LiveFeed {
  abstract readonly city: CityId;
  abstract trips(): Promise<Published<LiveTrip>>;
  abstract vehicles(): Promise<Published<LiveVehicle>>;
  abstract alerts(): Promise<Published<LiveAlert>>;
}

/** The adapters, one for every city that has a source. */
export const LIVE_FEEDS = Symbol('LIVE_FEEDS');
