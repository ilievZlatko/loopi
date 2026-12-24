import { Injectable } from '@nestjs/common';

import type { City, CityId } from '../cities/cities';
import { Clock } from '../common/clock';
import type { LiveTrip } from '../live/live-feed';
import { CatalogueService } from './catalogue.service';
import { serviceDayOf } from './service-dates';
import type { TripTimes } from './trip-planner';

/** A trip's timetable changes only with a new feed, which is a new graph. */
const TTL_MS = 60 * 60_000;

/** A live trip with its timetable. */
export interface Run {
  trip: LiveTrip;
  pattern: string;
  /** The service day it belongs to (`YYYY-MM-DD`). */
  date: string;
  /** The timetable's time at each stop. */
  scheduled: Map<string, Date>;
}

/** Puts the timetable's times beside what a live feed says of a trip. */
@Injectable()
export class TripTimesService {
  /** Null for a trip the timetable doesn't have, so it isn't asked for again. */
  private readonly cache = new Map<
    CityId,
    { trips: Map<string, TripTimes | null>; startedAt: number }
  >();

  constructor(
    private readonly catalogue: CatalogueService,
    private readonly clock: Clock,
  ) {}

  /** The trips that are in the timetable, by id. */
  async runs(city: City, trips: LiveTrip[]): Promise<Map<string, Run>> {
    const known = await this.times(
      city.id,
      trips.map((t) => t.id),
    );
    const runs = new Map<string, Run>();
    for (const trip of trips) {
      const times = known.get(trip.id);
      if (!times) continue;
      const seconds = new Map(times.calls.map((c) => [c.stopId, c.seconds]));
      const call = trip.calls.find((c) => c.at && seconds.has(c.stopId));
      const { date, start } = serviceDayOf(
        call?.at ?? trip.updatedAt,
        call ? seconds.get(call.stopId)! : times.calls[0]!.seconds,
        city.timeZone,
      );
      runs.set(trip.id, {
        trip,
        pattern: times.pattern,
        date,
        scheduled: new Map(
          times.calls.map((c) => [c.stopId, new Date(start.getTime() + c.seconds * 1000)]),
        ),
      });
    }
    return runs;
  }

  private async times(city: CityId, ids: string[]): Promise<Map<string, TripTimes | null>> {
    const now = this.clock.now().getTime();
    let kept = this.cache.get(city);
    if (!kept || now - kept.startedAt > TTL_MS) {
      kept = { trips: new Map(), startedAt: now };
      this.cache.set(city, kept);
    }
    const { trips } = kept;
    const missing = ids.filter((id) => !trips.has(id));
    if (missing.length > 0) {
      const found = await this.catalogue.ask((planner) => planner.tripTimes(missing));
      for (const id of missing) trips.set(id, found.get(id) ?? null);
    }
    return trips;
  }
}
