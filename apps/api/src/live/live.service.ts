import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';

import { city as cityOf, type CityId, cityOfId } from '../cities/cities';
import { Clock } from '../common/clock';
import { CONFIG, type Config } from '../common/config';
import { LiveLevel, TimeStatus } from './live.dto';
import {
  LIVE_FEEDS,
  type LiveAlert,
  type LiveFeed,
  type LiveTrip,
  type LiveVehicle,
  type Published,
} from './live-feed';

/** Without news for this long, live data is no longer live. */
export const FRESH_MS = 90_000;
/** Notices are about days and weeks, so they outlive a short silence. */
const ALERTS_KEPT_MS = 60 * 60_000;

/** How often each part of a feed is read. Expected times are the largest part, half a megabyte. */
const EVERY_MS = { vehicles: 10_000, trips: 20_000, alerts: 5 * 60_000 };
type Part = keyof typeof EVERY_MS;

/** The same trip runs again tomorrow under the same id: a time further away is another day's. */
const SAME_RUN_MS = 12 * 60 * 60_000;

/** When a trip leaves a stop, as well as we know. */
export interface StopTime {
  at: Date;
  status: TimeStatus;
  /** The vehicle on the trip. Only with a live time. */
  vehicle?: LiveVehicle;
}

interface CityState {
  trips?: { at: Date; byId: Map<string, LiveTrip>; lines: Set<string> };
  vehicles?: { at: Date; items: LiveVehicle[]; byTrip: Map<string, LiveVehicle> };
  alerts?: Published<LiveAlert>;
}

/**
 * Reads every city's live feed once for all riders and keeps the latest in
 * memory. It only ever answers with what is fresh, so a feed that stops turns
 * itself off.
 */
@Injectable()
export class LiveService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger('Live');
  private readonly state: Map<CityId, CityState>;
  private readonly timers = new Set<NodeJS.Timeout>();
  /** Parts that failed last time, to log a failure once and not every ten seconds. */
  private readonly failing = new Set<string>();
  private stopped = false;

  constructor(
    @Inject(LIVE_FEEDS) private readonly feeds: LiveFeed[],
    @Inject(CONFIG) private readonly config: Config,
    private readonly clock: Clock,
  ) {
    this.state = new Map(feeds.map((feed) => [feed.city, {}]));
  }

  onApplicationBootstrap(): void {
    if (this.config.LOOPI_LIVE === 'off') return;
    for (const feed of this.feeds)
      for (const part of Object.keys(EVERY_MS) as Part[]) void this.keepReading(feed, part);
  }

  onApplicationShutdown(): void {
    this.stopped = true;
    for (const timer of this.timers) clearTimeout(timer);
  }

  /** Reads every part of every feed once. */
  async refresh(): Promise<void> {
    await Promise.all(
      this.feeds.flatMap((feed) =>
        (Object.keys(EVERY_MS) as Part[]).map((part) => this.read(feed, part)),
      ),
    );
  }

  /** The cities whose live feeds are being read. */
  cities(): CityId[] {
    return this.config.LOOPI_LIVE === 'off' ? [] : [...this.state.keys()];
  }

  /** Whether the city has fresh live data for any line. */
  isLive(city: CityId): boolean {
    return this.vehicles(city).length > 0 || this.trips(city).length > 0;
  }

  /** How live a line is right now: Sofia's buses are while its metro isn't. */
  lineLevel(lineId: string): LiveLevel {
    const city = cityOfId(lineId)?.id;
    if (!city) return LiveLevel.None;
    if (this.freshTrips(city)?.lines.has(lineId)) return LiveLevel.Full;
    return this.vehicles(city).some((v) => v.lineId === lineId)
      ? LiveLevel.Positions
      : LiveLevel.None;
  }

  /**
   * When a trip leaves a stop, given the timetable's time for it. Undefined when
   * it no longer will: the vehicle has passed, or the trip is cancelled.
   */
  stopTime(tripId: string, stopId: string, scheduled: Date): StopTime | undefined {
    const asPlanned = { at: scheduled, status: TimeStatus.Scheduled };
    const trip = this.trip(tripId);
    if (!trip) return asPlanned;
    const running = trip.calls.find((c) => c.at)?.at ?? trip.updatedAt;
    if (Math.abs(running.getTime() - scheduled.getTime()) > SAME_RUN_MS) return asPlanned;
    if (trip.cancelled) return undefined;

    const vehicle = this.vehicleOn(tripId);
    const call = trip.calls.find((c) => c.stopId === stopId);
    if (!call) return vehicle ? undefined : asPlanned;
    if (!call.at) return asPlanned;
    if (vehicle) return { at: call.at, status: TimeStatus.Live, vehicle };
    // Without a vehicle the feed mostly repeats the timetable. That isn't news.
    return call.at.getTime() === scheduled.getTime()
      ? asPlanned
      : { at: call.at, status: TimeStatus.Estimated };
  }

  /** The city's trips the feed has fresh news about. */
  trips(city: CityId): LiveTrip[] {
    const fresh = this.freshTrips(city);
    return fresh ? [...fresh.byId.values()].filter((t) => this.isFresh(t.updatedAt)) : [];
  }

  trip(id: string): LiveTrip | undefined {
    const city = cityOfId(id)?.id;
    const trip = city && this.freshTrips(city)?.byId.get(id);
    return trip && this.isFresh(trip.updatedAt) ? trip : undefined;
  }

  /** The city's vehicles that were heard from in the last 90 seconds. */
  vehicles(city: CityId): LiveVehicle[] {
    return (this.state.get(city)?.vehicles?.items ?? []).filter((v) => this.isFresh(v.seenAt));
  }

  vehicle(id: string): LiveVehicle | undefined {
    const city = cityOfId(id)?.id;
    return city && this.vehicles(city).find((v) => v.id === id);
  }

  /** The notices that apply now or later. Undefined when the city has none to read, or they are too old. */
  alerts(city: CityId): LiveAlert[] | undefined {
    const alerts = this.state.get(city)?.alerts;
    const now = this.clock.now();
    if (!alerts || now.getTime() - alerts.at.getTime() > ALERTS_KEPT_MS) return undefined;
    return alerts.items.filter(
      (a) => a.periods.length === 0 || a.periods.some((p) => !p.end || p.end > now),
    );
  }

  private vehicleOn(tripId: string): LiveVehicle | undefined {
    const city = cityOfId(tripId)?.id;
    const vehicle = city && this.state.get(city)?.vehicles?.byTrip.get(tripId);
    return vehicle && this.isFresh(vehicle.seenAt) ? vehicle : undefined;
  }

  private freshTrips(city: CityId): CityState['trips'] {
    const trips = this.state.get(city)?.trips;
    return trips && this.isFresh(trips.at) ? trips : undefined;
  }

  /** A time well ahead of ours is a broken clock, not news. */
  private isFresh(at: Date): boolean {
    return Math.abs(this.clock.now().getTime() - at.getTime()) <= FRESH_MS;
  }

  private async keepReading(feed: LiveFeed, part: Part): Promise<void> {
    await this.read(feed, part);
    if (this.stopped) return;
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      void this.keepReading(feed, part);
    }, EVERY_MS[part]);
    this.timers.add(timer);
  }

  /** Reads one part. When that fails, what we have stays until it's too old. */
  private async read(feed: LiveFeed, part: Part): Promise<void> {
    const name = `${cityOf(feed.city).names.en}'s live ${part}`;
    try {
      const state = this.state.get(feed.city)!;
      if (part === 'trips') {
        const { at, items } = await feed.trips();
        state.trips = {
          at,
          byId: new Map(items.map((t) => [t.id, t])),
          lines: new Set(items.map((t) => t.lineId)),
        };
      } else if (part === 'vehicles') {
        const { at, items } = await feed.vehicles();
        state.vehicles = { at, items, byTrip: new Map(items.map((v) => [v.tripId, v])) };
      } else {
        state.alerts = await feed.alerts();
      }
      if (this.failing.delete(name)) this.logger.log(`${name} are back.`);
    } catch (error) {
      if (this.failing.has(name)) return;
      this.failing.add(name);
      this.logger.warn(`${name} can't be read: ${(error as Error).message}`);
    }
  }
}
