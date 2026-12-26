import { Injectable } from '@nestjs/common';

import type { City, CityId } from '../cities/cities';
import { Clock } from '../common/clock';
import { TimeStatus } from '../live/live.dto';
import { LiveService } from '../live/live.service';
import { Locale } from '../users/user.dto';
import { type CatalogueLine, CatalogueService } from './catalogue.service';
import { feedName } from './feed-names';
import type {
  LineDetailDto,
  LineDirectionDto,
  LinesDto,
  LineStopTimeDto,
  StopDeparturesDto,
} from './lines.dto';
import { localDate, planDay, utcOffsetMs } from './service-dates';
import { timesAlong, usualGap } from './timetable';
import { type DepartureFilter, toDepartures, toLineSummary, toStop } from './transit-dtos';
import { type PlannerTrip, TIMETABLE_TTL_MS } from './trip-planner';

export interface DayTrips {
  trips: PlannerTrip[];
  /** Whether they are another day's, because the timetable doesn't cover this one. */
  estimated: boolean;
}

const DAY_MS = 24 * 60 * 60_000;
/** Until this hour a trip of yesterday's service day can still be on the road. */
const NIGHT_ENDS = 12;
/** How many times to show at each stop of a line. */
const NEXT = 2;

/** A trip's times at the stops of a route, and whether they are another day's. */
interface TimedTrip {
  trip: PlannerTrip;
  times: (Date | undefined)[];
  estimated: boolean;
}

/** The cities' lines, their stops and times. */
@Injectable()
export class TimetableService {
  /** Lines' trips by line and day. The app asks again every few seconds. */
  private readonly kept = new Map<string, DayTrips & { fetchedAt: number }>();

  constructor(
    private readonly catalogue: CatalogueService,
    private readonly live: LiveService,
    private readonly clock: Clock,
  ) {}

  async lines(city: CityId, locale: Locale = Locale.Bg): Promise<LinesDto> {
    const { lines } = await this.catalogue.of(city);
    return { lines: lines.map((entry) => this.summary(entry, locale)) };
  }

  async line(id: string, date?: string, locale: Locale = Locale.Bg): Promise<LineDetailDto> {
    const { city, entry } = await this.catalogue.line(id);
    const today = this.today(city);
    const day = date ?? today;
    const { trips, estimated } = await this.tripsOn(id, day, city);
    const around = day === today ? await this.tripsAround(id, city) : [];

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
      const { stops } = direction.main;
      const along = (days: DayTrips[]): TimedTrip[] =>
        days.flatMap((d) =>
          d.trips
            .filter((t) => direction.codes.includes(t.pattern))
            .map((trip) => ({ trip, times: timesAlong(stops, trip), estimated: d.estimated })),
        );
      const daily = along([{ trips, estimated }]);
      const soon = along(around);
      return {
        id: direction.id,
        to: feedName(stops[stops.length - 1]!, locale),
        stops: stops.map((s, i) => {
          const call = sample?.calls[i];
          const here = daily
            .flatMap(({ times }) => times[i] ?? [])
            .sort((a, b) => a.getTime() - b.getTime());
          return {
            ...toStop(s, locale),
            minutes:
              begin !== undefined && call ? Math.round((call.at.getTime() - begin) / 60_000) : null,
            first_at: here[0] ?? null,
            last_at: here[here.length - 1] ?? null,
            next: this.nextAt(s.id, i, soon),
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
      line: this.summary(entry, locale),
      date: day,
      timetable_estimated: estimated,
      directions: shown,
    };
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
    const timed = (found ?? []).map((d) => {
      const at = plan.move(d.at);
      const real = plan.estimated
        ? { at, status: TimeStatus.Estimated }
        : // One that has passed stays in the day's list, with its timetable time.
          (this.live.stopTime(d.tripId, stopId, at) ?? { at, status: TimeStatus.Scheduled });
      return { ...d, at, real };
    });
    const here = catalogue.linesAt.get(stopId) ?? new Set<string>();
    return {
      stop: toStop(stop, locale),
      date: day,
      timetable_estimated: plan.estimated,
      lines: catalogue.lines
        .filter(({ line }) => here.has(line.id))
        .map((entry) => this.summary(entry, locale)),
      departures: toDepartures(timed, stopId, catalogue, query, locale),
    };
  }

  /**
   * The trips that can still be ahead: today's, at night yesterday's that run
   * past midnight, and tomorrow's for when today's are over.
   */
  async tripsAround(lineId: string, city: City): Promise<DayTrips[]> {
    const now = this.clock.now();
    const hour = new Date(now.getTime() + utcOffsetMs(now, city.timeZone)).getUTCHours();
    const days = [0, hour < NIGHT_ENDS ? -1 : 1].map((plus) =>
      localDate(new Date(now.getTime() + plus * DAY_MS), city.timeZone),
    );
    return Promise.all(days.map((day) => this.tripsOn(lineId, day, city)));
  }

  /** The next times at the route's stop number `index`. */
  private nextAt(stopId: string, index: number, trips: TimedTrip[]): LineStopTimeDto[] {
    const now = this.clock.now();
    return (
      trips
        .flatMap(({ trip, times, estimated }): LineStopTimeDto[] => {
          const scheduled = times[index];
          if (!scheduled) return [];
          const real = estimated
            ? { at: scheduled, status: TimeStatus.Estimated }
            : this.live.stopTime(trip.id, stopId, scheduled);
          if (!real || (real.at < now && real.status !== TimeStatus.Live)) return [];
          // On a loop the news can be about the other time it stops here.
          const away = Math.abs(real.at.getTime() - scheduled.getTime());
          const isOther = trip.calls.some(
            (c) => c.stopId === stopId && Math.abs(real.at.getTime() - c.at.getTime()) < away,
          );
          return isOther
            ? []
            : [{ trip_id: trip.id, time: real.at, scheduled_time: scheduled, status: real.status }];
        })
        .sort((a, b) => a.time.getTime() - b.time.getTime())
        // Two buses in the same minute are one time to the rider.
        .filter((t, i, all) => t.time.getTime() !== all[i - 1]?.time.getTime())
        .slice(0, NEXT)
    );
  }

  /** A line's trips on a day, or the same weekday's outside the timetable. */
  async tripsOn(lineId: string, day: string, city: City): Promise<DayTrips> {
    const now = this.clock.now().getTime();
    const key = `${lineId} ${day}`;
    const known = this.kept.get(key);
    if (known && now - known.fetchedAt < TIMETABLE_TTL_MS) return known;
    for (const [old, { fetchedAt }] of this.kept)
      if (now - fetchedAt >= TIMETABLE_TTL_MS) this.kept.delete(old);
    const plan = planDay(day, await this.catalogue.serviceRange(city.id), city.timeZone);
    const found = await this.catalogue.ask((planner) => planner.lineTrips(lineId, plan.date));
    const trips = (found ?? []).map((trip) => ({
      ...trip,
      calls: trip.calls.map((c) => ({ ...c, at: plan.move(c.at) })),
    }));
    const value = { trips, estimated: plan.estimated, fetchedAt: now };
    this.kept.set(key, value);
    return value;
  }

  private summary(entry: CatalogueLine, locale: Locale) {
    return toLineSummary(entry, this.live.lineLevel(entry.line.id), locale);
  }

  private today(city: City): string {
    return localDate(this.clock.now(), city.timeZone);
  }
}
