import { HttpStatus, Injectable } from '@nestjs/common';

import { type City, cityAt, cityOfId } from '../cities/cities';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { distance, type Point } from '../common/geo';
import { LiveLevel, TimeStatus } from '../live/live.dto';
import type { LiveVehicle } from '../live/live-feed';
import { LiveService } from '../live/live.service';
import { Locale } from '../users/user.dto';
import {
  type Catalogue,
  type CataloguePattern,
  CatalogueService,
  pathOf,
} from './catalogue.service';
import { feedName } from './feed-names';
import { lineColors } from './line-colors';
import type { LineMode } from './lines.dto';
import { localDate, utcOffsetMs } from './service-dates';
import { type DayTrips, TimetableService } from './timetable.service';
import { toStop } from './transit-dtos';
import { type Run, TripTimesService } from './trip-times.service';
import { headingAt, vehicleAt } from './vehicles';
import type {
  LineVehiclesDto,
  NearbyVehiclesDto,
  VehicleDetailDto,
  VehicleDto,
} from './vehicles.dto';

/** A line's trips are asked for again after this long, for scheduled positions. */
const TRIPS_TTL_MS = 10 * 60_000;
const DAY_MS = 24 * 60 * 60_000;
/** Until this hour a trip of yesterday's service day can still be on the road. */
const NIGHT_ENDS = 12;

/** The vehicles on the road: real ones where a city shares them, else the timetable's. */
@Injectable()
export class VehiclesService {
  /** Each line's trips around now, by its id. */
  private readonly tripsCache = new Map<string, DayTrips & { day: string; fetchedAt: number }>();

  constructor(
    private readonly catalogue: CatalogueService,
    private readonly timetable: TimetableService,
    private readonly tripTimes: TripTimesService,
    private readonly live: LiveService,
    private readonly clock: Clock,
  ) {}

  /** A line with live data shows only real vehicles: a trip without one isn't made up. */
  async onLine(
    lineId: string,
    direction?: 0 | 1,
    locale: Locale = Locale.Bg,
  ): Promise<LineVehiclesDto> {
    const { city, catalogue } = await this.catalogue.line(lineId);
    const at = this.clock.now();
    const live = this.live.lineLevel(lineId);
    const { vehicles, estimated } =
      live === LiveLevel.None
        ? await this.scheduled(lineId, city, catalogue, at, locale)
        : {
            vehicles: await this.real(
              city,
              catalogue,
              this.live.vehicles(city.id).filter((v) => v.lineId === lineId),
              locale,
            ),
            estimated: false,
          };
    return {
      at,
      live,
      timetable_estimated: estimated,
      vehicles: vehicles.filter((v) => direction === undefined || v.direction === direction),
    };
  }

  /** The point is only used to pick the vehicles: it's never kept or logged. */
  async nearby(
    point: Point,
    radius: number,
    locale: Locale = Locale.Bg,
  ): Promise<NearbyVehiclesDto> {
    const city = cityAt(point);
    if (!city) {
      throw new ApiError(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'outside_service_area',
        'The point is outside the cities Loopi serves.',
      );
    }
    const all = this.live.vehicles(city.id);
    const near = all
      .map((vehicle) => ({ vehicle, metres: distance(point, vehicle) }))
      .filter(({ metres }) => metres <= radius)
      .sort((a, b) => a.metres - b.metres)
      .map(({ vehicle }) => vehicle);
    return {
      city: city.id,
      at: this.clock.now(),
      live: all.length > 0,
      vehicles: near.length
        ? await this.real(city, await this.catalogue.of(city.id), near, locale)
        : [],
    };
  }

  /** One live vehicle with the stops ahead of it, or 404 after 90 seconds without news. */
  async one(id: string, locale: Locale = Locale.Bg): Promise<VehicleDetailDto> {
    const city = cityOfId(id);
    const vehicle = this.live.vehicle(id);
    const catalogue = city && vehicle && (await this.catalogue.of(city.id));
    const [shown] = catalogue ? await this.real(city, catalogue, [vehicle], locale) : [];
    if (!catalogue || !shown) {
      throw new ApiError(
        HttpStatus.NOT_FOUND,
        'vehicle_not_found',
        'There is no news of such a vehicle right now.',
      );
    }
    const trip = this.live.trip(vehicle.tripId);
    const run = trip && (await this.tripTimes.runs(city, [trip])).get(trip.id);
    return {
      at: this.clock.now(),
      vehicle: shown,
      stops: (run?.trip.calls ?? []).flatMap((call) => {
        const stop = catalogue.stops.get(call.stopId);
        const scheduled = run!.scheduled.get(call.stopId);
        if (!stop || !scheduled) return [];
        return [
          {
            ...toStop(stop, locale),
            time: call.at ?? scheduled,
            scheduled_time: scheduled,
            status: call.at ? TimeStatus.Live : TimeStatus.Scheduled,
          },
        ];
      }),
    };
  }

  /** Live vehicles with their names. One on a trip the timetable doesn't have is left out. */
  private async real(
    city: City,
    catalogue: Catalogue,
    vehicles: LiveVehicle[],
    locale: Locale,
  ): Promise<VehicleDto[]> {
    // A trip the feed has no expected times for still tells the line and the way.
    const trips = vehicles.map(
      (v) =>
        this.live.trip(v.tripId) ?? {
          id: v.tripId,
          lineId: v.lineId,
          updatedAt: v.seenAt,
          cancelled: false,
          calls: [],
        },
    );
    const runs = await this.tripTimes.runs(city, trips);
    return vehicles.flatMap((v) => {
      const run = runs.get(v.tripId);
      const on = run && catalogue.patterns.get(run.pattern);
      return on ? [this.realOne(v, run, on, catalogue, locale)] : [];
    });
  }

  private realOne(
    v: LiveVehicle,
    run: Run,
    on: CataloguePattern,
    catalogue: Catalogue,
    locale: Locale,
  ): VehicleDto {
    const { stops } = on.pattern;
    const next = run.trip.calls[0];
    const index = next ? stops.findIndex((s) => s.id === next.stopId) : -1;
    return {
      ...describe(on, locale),
      id: v.id,
      status: TimeStatus.Live,
      seen_at: v.seenAt,
      trip_id: v.tripId,
      lat: round(v.lat),
      lon: round(v.lon),
      heading: index < 0 ? null : headingAt(pathOf(catalogue, on.pattern), v, index),
      next_stop: index < 0 ? null : toStop(stops[index]!, locale),
      next_at: (index >= 0 && next?.at) || null,
      next_scheduled_at: (index >= 0 && next && run.scheduled.get(next.stopId)) || null,
    };
  }

  /**
   * Where the line's vehicles should be by the timetable: one for each trip that
   * has left its first stop and not yet reached its last.
   */
  private async scheduled(
    lineId: string,
    city: City,
    catalogue: Catalogue,
    now: Date,
    locale: Locale,
  ): Promise<{ vehicles: VehicleDto[]; estimated: boolean }> {
    const { trips, estimated } = await this.tripsNow(lineId, city);
    const vehicles = trips.flatMap((trip): VehicleDto[] => {
      const on = catalogue.patterns.get(trip.pattern);
      const at = on && vehicleAt(trip, on.pattern, pathOf(catalogue, on.pattern), now);
      if (!at) return [];
      const due = trip.calls[at.nextStop]!.at;
      return [
        {
          ...describe(on, locale),
          id: trip.id,
          status: estimated ? TimeStatus.Estimated : TimeStatus.Scheduled,
          seen_at: null,
          trip_id: trip.id,
          lat: round(at.lat),
          lon: round(at.lon),
          heading: at.heading,
          next_stop: toStop(on.pattern.stops[at.nextStop]!, locale),
          next_at: due,
          next_scheduled_at: due,
        },
      ];
    });
    return { vehicles, estimated };
  }

  /**
   * Today's trips, and at night yesterday's that run past midnight. Kept for a
   * few minutes: the app asks for the vehicles every few seconds.
   */
  private async tripsNow(lineId: string, city: City): Promise<DayTrips> {
    const now = this.clock.now();
    const day = localDate(now, city.timeZone);
    const kept = this.tripsCache.get(lineId);
    if (kept?.day === day && now.getTime() - kept.fetchedAt < TRIPS_TTL_MS) return kept;

    const days = [day];
    const hour = new Date(now.getTime() + utcOffsetMs(now, city.timeZone)).getUTCHours();
    if (hour < NIGHT_ENDS) days.push(localDate(new Date(now.getTime() - DAY_MS), city.timeZone));
    const found = await Promise.all(days.map((d) => this.timetable.tripsOn(lineId, d, city)));
    const value = {
      trips: found.flatMap((f) => f.trips),
      estimated: found[0]!.estimated,
      day,
      fetchedAt: now.getTime(),
    };
    this.tripsCache.set(lineId, value);
    return value;
  }
}

/** What a vehicle's trip is: its line, which way it goes and where it ends. */
function describe({ line, direction, last }: CataloguePattern, locale: Locale) {
  return {
    line_id: line.id,
    line: line.name,
    mode: line.mode as LineMode,
    ...lineColors(line.color),
    direction,
    to: feedName(last, locale),
  };
}

/** Five decimals: about a metre, plenty for a marker. */
function round(degrees: number): number {
  return Math.round(degrees * 1e5) / 1e5;
}
