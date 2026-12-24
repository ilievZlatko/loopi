import { Injectable } from '@nestjs/common';

import type { City, CityId } from '../cities/cities';
import { Clock } from '../common/clock';
import { Locale } from '../users/user.dto';
import { CatalogueService } from './catalogue.service';
import { feedName } from './feed-names';
import type {
  LineDetailDto,
  LineDirectionDto,
  LinesDto,
  LineVehiclesDto,
  StopDeparturesDto,
} from './lines.dto';
import { localDate, planDay } from './service-dates';
import { usualGap } from './timetable';
import { type DepartureFilter, toDepartures, toLineSummary, toStop } from './transit-dtos';
import type { PlannerTrip } from './trip-planner';
import { placeStops, vehicleAt } from './vehicles';

/** A day's trips are asked for again after this long, for scheduled bus positions. */
const TRIPS_TTL_MS = 10 * 60_000;

interface DayTrips {
  trips: PlannerTrip[];
  /** Whether they are another day's, because the timetable doesn't cover this one. */
  estimated: boolean;
}

/** The cities' lines, their stops and times. */
@Injectable()
export class TimetableService {
  /** Each line's trips today, by its id. */
  private readonly tripsCache = new Map<string, DayTrips & { day: string; fetchedAt: number }>();

  constructor(
    private readonly catalogue: CatalogueService,
    private readonly clock: Clock,
  ) {}

  async lines(city: CityId, locale: Locale = Locale.Bg): Promise<LinesDto> {
    const { lines } = await this.catalogue.of(city);
    return { lines: lines.map((entry) => toLineSummary(entry, locale)) };
  }

  async line(id: string, date?: string, locale: Locale = Locale.Bg): Promise<LineDetailDto> {
    const { city, entry } = await this.catalogue.line(id);
    const day = date ?? this.today(city);
    const { trips, estimated } = await this.tripsOn(id, day, city);

    const shown: LineDirectionDto[] = entry.directions.map((direction) => {
      const own = trips.filter((t) => direction.codes.includes(t.pattern));
      // Times at the main route's first stop: a short turn that starts later along doesn't count.
      const firstStop = direction.main.stops[0]!.id;
      const atFirst = own.flatMap((t) =>
        t.calls.filter((c) => c.stopId === firstStop).map((c) => c.at),
      );
      const starts = (atFirst.length ? atFirst : own.map((t) => t.calls[0]!.at)).sort(
        (a, b) => a.getTime() - b.getTime(),
      );
      // Minutes along the main route, from its first trip that day.
      const sample = own
        .filter((t) => t.pattern === direction.main.code)
        .sort((a, b) => a.calls[0]!.at.getTime() - b.calls[0]!.at.getTime())[0];
      const begin = sample?.calls[0]?.at.getTime();
      return {
        id: direction.id,
        to: feedName(direction.main.stops[direction.main.stops.length - 1]!, locale),
        stops: direction.main.stops.map((s, i) => {
          const call = sample?.calls[i];
          return {
            ...toStop(s, locale),
            minutes:
              begin !== undefined && call ? Math.round((call.at.getTime() - begin) / 60_000) : null,
          };
        }),
        shape: direction.main.geometry ?? null,
        trips: own.length,
        every_minutes: usualGap(starts),
        first_departure: starts[0] ?? null,
        last_departure: starts[starts.length - 1] ?? null,
      };
    });

    return {
      line: toLineSummary(entry, locale),
      date: day,
      timetable_estimated: estimated,
      directions: shown,
    };
  }

  /**
   * Where the line's vehicles should be now by the timetable: one
   * per trip that has left its first stop and not yet reached its last.
   */
  async vehicles(
    id: string,
    direction?: 0 | 1,
    locale: Locale = Locale.Bg,
  ): Promise<LineVehiclesDto> {
    const { city, catalogue, entry } = await this.catalogue.line(id);
    const now = this.clock.now();
    const { trips, estimated } = await this.tripsToday(id, city);
    const vehicles = trips.flatMap((trip) => {
      const known = catalogue.patterns.get(trip.pattern);
      const pattern = entry.line.patterns.find((p) => p.code === trip.pattern);
      if (!known || !pattern) return [];
      if (direction !== undefined && known.direction !== direction) return [];
      let path = catalogue.paths.get(pattern.code);
      if (!path) {
        path = placeStops(pattern.stops, pattern.geometry);
        catalogue.paths.set(pattern.code, path);
      }
      const at = vehicleAt(trip, pattern, path, now);
      if (!at) return [];
      return [
        {
          id: `${trip.pattern} ${trip.calls[0]!.at.toISOString()}`,
          direction: known.direction,
          lat: round(at.lat),
          lon: round(at.lon),
          heading: at.heading,
          next_stop: toStop(pattern.stops[at.nextStop]!, locale),
          next_at: trip.calls[at.nextStop]!.at,
        },
      ];
    });
    return { at: now, timetable_estimated: estimated, vehicles };
  }

  async stopDepartures(
    stopId: string,
    query: DepartureFilter & { date?: string },
    locale: Locale = Locale.Bg,
  ): Promise<StopDeparturesDto> {
    const { city, catalogue, stop } = await this.catalogue.stop(stopId);
    const day = query.date ?? this.today(city);
    const plan = planDay(day, await this.catalogue.serviceRange(city.id), city.timeZone);
    const found = await this.catalogue.ask((planner) => planner.stopDepartures(stopId, plan.date));
    const moved = (found ?? []).map((d) => ({ ...d, at: plan.move(d.at) }));
    const here = catalogue.linesAt.get(stopId) ?? new Set<string>();
    return {
      stop: toStop(stop, locale),
      date: day,
      timetable_estimated: plan.estimated,
      lines: catalogue.lines
        .filter(({ line }) => here.has(line.id))
        .map((entry) => toLineSummary(entry, locale)),
      departures: toDepartures(moved, stopId, catalogue, query, locale),
    };
  }

  /** A line's trips on a day, or the same weekday's outside the timetable. */
  private async tripsOn(lineId: string, day: string, city: City): Promise<DayTrips> {
    const plan = planDay(day, await this.catalogue.serviceRange(city.id), city.timeZone);
    const found = await this.catalogue.ask((planner) => planner.lineTrips(lineId, plan.date));
    const trips = (found ?? []).map((trip) => ({
      ...trip,
      calls: trip.calls.map((c) => ({ ...c, at: plan.move(c.at) })),
    }));
    return { trips, estimated: plan.estimated };
  }

  /** Today's trips, kept for a few minutes: the app asks for the vehicles every few seconds. */
  private async tripsToday(lineId: string, city: City): Promise<DayTrips> {
    const day = this.today(city);
    const now = this.clock.now().getTime();
    const kept = this.tripsCache.get(lineId);
    if (kept?.day === day && now - kept.fetchedAt < TRIPS_TTL_MS) return kept;
    const value = { ...(await this.tripsOn(lineId, day, city)), day, fetchedAt: now };
    this.tripsCache.set(lineId, value);
    return value;
  }

  private today(city: City): string {
    return localDate(this.clock.now(), city.timeZone);
  }
}

/** Five decimals: about a metre, plenty for a marker. */
function round(degrees: number): number {
  return Math.round(degrees * 1e5) / 1e5;
}
