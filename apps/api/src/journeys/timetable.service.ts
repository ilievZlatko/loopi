import { Injectable } from '@nestjs/common';

import type { City, CityId } from '../cities/cities';
import { Clock } from '../common/clock';
import { TimeStatus } from '../live/live.dto';
import { LiveService } from '../live/live.service';
import { Locale } from '../users/user.dto';
import { type CatalogueLine, CatalogueService } from './catalogue.service';
import { feedName } from './feed-names';
import type { LineDetailDto, LineDirectionDto, LinesDto, StopDeparturesDto } from './lines.dto';
import { localDate, planDay } from './service-dates';
import { usualGap } from './timetable';
import { type DepartureFilter, toDepartures, toLineSummary, toStop } from './transit-dtos';
import type { PlannerTrip } from './trip-planner';

export interface DayTrips {
  trips: PlannerTrip[];
  /** Whether they are another day's, because the timetable doesn't cover this one. */
  estimated: boolean;
}

/** The cities' lines, their stops and times. */
@Injectable()
export class TimetableService {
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

  /** A line's trips on a day, or the same weekday's outside the timetable. */
  async tripsOn(lineId: string, day: string, city: City): Promise<DayTrips> {
    const plan = planDay(day, await this.catalogue.serviceRange(city.id), city.timeZone);
    const found = await this.catalogue.ask((planner) => planner.lineTrips(lineId, plan.date));
    const trips = (found ?? []).map((trip) => ({
      ...trip,
      calls: trip.calls.map((c) => ({ ...c, at: plan.move(c.at) })),
    }));
    return { trips, estimated: plan.estimated };
  }

  private summary(entry: CatalogueLine, locale: Locale) {
    return toLineSummary(entry, this.live.lineLevel(entry.line.id), locale);
  }

  private today(city: City): string {
    return localDate(this.clock.now(), city.timeZone);
  }
}
