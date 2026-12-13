import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { Locale } from '../users/user.dto';
import { feedName } from './feed-names';
import { hexColor } from './journeys.service';
import {
  type DepartureDto,
  type LineDetailDto,
  type LineDirectionDto,
  LineMode,
  type LinesDto,
  type LineSummaryDto,
  type StopDeparturesDto,
} from './lines.dto';
import type { StopDto } from './stops.dto';
import {
  type Direction,
  dateCovered,
  lineEnds,
  localDate,
  splitDirections,
  usualGap,
} from './timetable';
import {
  type PlannerLine,
  type PlannerStop,
  PlannerUnavailableError,
  TripPlanner,
} from './trip-planner';

/** Lines change only with a new timetable, so they're kept for an hour. */
const TTL_MS = 60 * 60_000;
const GREY = '#8E8E93';

interface Catalogue {
  lines: { line: PlannerLine; directions: Direction[] }[];
  byId: Map<string, { line: PlannerLine; directions: Direction[] }>;
  /** What each pattern is: its line, which way it goes and where it ends. */
  patterns: Map<string, { line: PlannerLine; direction: 0 | 1; last: PlannerStop }>;
  stops: Map<string, PlannerStop>;
  /** The lines that call at each stop. */
  linesAt: Map<string, Set<string>>;
}

/** "9" before "10", "31" before "31A", "209" before "209 Б". */
const byNumber = (a: PlannerLine, b: PlannerLine) =>
  a.name.localeCompare(b.name, 'bg', { numeric: true });

/** The timetable's lines, their stops and times (screens 13, 14, 14b and 15). */
@Injectable()
export class TimetableService {
  private readonly logger = new Logger('Timetable');
  private cache?: { value: Catalogue; fetchedAt: number };

  constructor(
    private readonly planner: TripPlanner,
    private readonly clock: Clock,
  ) {}

  async lines(locale: Locale = Locale.Bg): Promise<LinesDto> {
    const { lines } = await this.catalogue();
    return { lines: lines.map(({ line, directions }) => summary(line, directions, locale)) };
  }

  async line(id: string, date?: string, locale: Locale = Locale.Bg): Promise<LineDetailDto> {
    const { byId } = await this.catalogue();
    const entry = byId.get(id);
    if (!entry)
      throw new ApiError(HttpStatus.NOT_FOUND, 'line_not_found', 'There is no such line.');
    const { line, directions } = entry;
    const day = date ?? this.today();
    const covered = dateCovered(day, await this.guard(() => this.planner.serviceRange()));
    const trips = covered ? ((await this.guard(() => this.planner.lineTrips(id, day))) ?? []) : [];

    const shown: LineDirectionDto[] = directions.map((direction) => {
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
        to: feedName(direction.main.stops[direction.main.stops.length - 1]!.name, locale),
        stops: direction.main.stops.map((s, i) => {
          const call = sample?.calls[i];
          return {
            ...stop(s, locale),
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
      line: summary(line, directions, locale),
      date: day,
      in_timetable: covered,
      directions: shown,
    };
  }

  async stopDepartures(
    stopId: string,
    query: { date?: string; line?: string; direction?: 0 | 1 },
    locale: Locale = Locale.Bg,
  ): Promise<StopDeparturesDto> {
    const catalogue = await this.catalogue();
    const found = catalogue.stops.get(stopId);
    if (!found)
      throw new ApiError(HttpStatus.NOT_FOUND, 'stop_not_found', 'There is no such stop.');
    const day = query.date ?? this.today();
    const covered = dateCovered(day, await this.guard(() => this.planner.serviceRange()));
    const raw = covered
      ? ((await this.guard(() => this.planner.stopDepartures(stopId, day))) ?? [])
      : [];

    const departures: DepartureDto[] = raw
      .flatMap((d) => {
        const pattern = catalogue.patterns.get(d.pattern);
        // A trip ends here: riders can't board it.
        if (!pattern || pattern.last.id === stopId) return [];
        if (query.line !== undefined && pattern.line.id !== query.line) return [];
        if (query.direction !== undefined && pattern.direction !== query.direction) return [];
        return [
          {
            line_id: pattern.line.id,
            line: pattern.line.name,
            mode: mode(pattern.line),
            color: color(pattern.line),
            direction: pattern.direction,
            to: feedName(pattern.last.name, locale),
            time: d.at,
          },
        ];
      })
      .sort((a, b) => a.time.getTime() - b.time.getTime());

    const here = catalogue.linesAt.get(stopId) ?? new Set<string>();
    return {
      stop: stop(found, locale),
      date: day,
      in_timetable: covered,
      lines: catalogue.lines
        .filter(({ line }) => here.has(line.id))
        .map(({ line, directions }) => summary(line, directions, locale)),
      departures,
    };
  }

  private today(): string {
    return localDate(this.clock.now());
  }

  private async catalogue(): Promise<Catalogue> {
    const now = this.clock.now().getTime();
    if (this.cache && now - this.cache.fetchedAt < TTL_MS) return this.cache.value;
    const lines = (await this.guard(() => this.planner.lines())).sort(byNumber);
    const value: Catalogue = {
      lines: [],
      byId: new Map(),
      patterns: new Map(),
      stops: new Map(),
      linesAt: new Map(),
    };
    for (const line of lines) {
      const directions = splitDirections(line.patterns);
      if (directions.length === 0) continue;
      const entry = { line, directions };
      value.lines.push(entry);
      value.byId.set(line.id, entry);
      for (const direction of directions) {
        for (const code of direction.codes) {
          const pattern = line.patterns.find((p) => p.code === code)!;
          value.patterns.set(code, {
            line,
            direction: direction.id,
            last: pattern.stops[pattern.stops.length - 1]!,
          });
          for (const s of pattern.stops) {
            value.stops.set(s.id, s);
            const at = value.linesAt.get(s.id) ?? new Set<string>();
            at.add(line.id);
            value.linesAt.set(s.id, at);
          }
        }
      }
    }
    this.cache = { value, fetchedAt: now };
    return value;
  }

  private async guard<T>(call: () => Promise<T>): Promise<T> {
    try {
      return await call();
    } catch (error) {
      if (error instanceof PlannerUnavailableError) {
        this.logger.warn(error.message);
        throw new ApiError(
          HttpStatus.SERVICE_UNAVAILABLE,
          'planner_unavailable',
          'The timetable is not available right now.',
        );
      }
      throw error;
    }
  }
}

function mode(line: PlannerLine): LineMode {
  return line.mode === 'trolleybus' ? LineMode.Trolleybus : LineMode.Bus;
}

function color(line: PlannerLine): string {
  return hexColor(line.color) ?? GREY;
}

function stop(s: PlannerStop, locale: Locale): StopDto {
  return { id: s.id, name: feedName(s.name, locale), lat: s.lat, lon: s.lon };
}

function summary(line: PlannerLine, directions: Direction[], locale: Locale): LineSummaryDto {
  const main = directions[0]!.main;
  const fallback = {
    from: feedName(main.stops[0]!.name, locale),
    to: feedName(main.stops[main.stops.length - 1]!.name, locale),
  };
  return {
    id: line.id,
    name: line.name,
    mode: mode(line),
    color: color(line),
    ...lineEnds(line.longName, locale, fallback),
  };
}
