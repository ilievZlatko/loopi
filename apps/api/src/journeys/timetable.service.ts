import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { type City, type CityId, cityOfId } from '../cities/cities';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { Locale } from '../users/user.dto';
import { feedName } from './feed-names';
import { lineColors } from './line-colors';
import {
  type DepartureDto,
  type LineDetailDto,
  type LineDirectionDto,
  LineMode,
  type LinesDto,
  type LineSummaryDto,
  type LineVehiclesDto,
  type StopDeparturesDto,
} from './lines.dto';
import type { StopDto } from './stops.dto';
import type { ServiceRange } from './service-dates';
import {
  type Direction,
  dateCovered,
  localDate,
  namedEnds,
  routeEnds,
  splitDirections,
  usualGap,
} from './timetable';
import {
  type PlannerLine,
  type PlannerStop,
  type PlannerTrip,
  PlannerUnavailableError,
  TripPlanner,
} from './trip-planner';
import { type PlacedPath, placeStops, vehicleAt } from './vehicles';

/** Lines change only with a new timetable, so they're kept for an hour. */
const TTL_MS = 60 * 60_000;
/** A day's trips are asked for again after this long, for scheduled bus positions. */
const TRIPS_TTL_MS = 10 * 60_000;

interface Catalogue {
  lines: { line: PlannerLine; directions: Direction[] }[];
  byId: Map<string, { line: PlannerLine; directions: Direction[] }>;
  /** What each pattern is: its line, which way it goes and where it ends. */
  patterns: Map<string, { line: PlannerLine; direction: 0 | 1; last: PlannerStop }>;
  stops: Map<string, PlannerStop>;
  /** The lines that call at each stop. */
  linesAt: Map<string, Set<string>>;
  /** Each pattern's stops placed along its path, filled as vehicles are asked for. */
  paths: Map<string, PlacedPath>;
}

/** In Sofia a metro line, a tram, a trolleybus and a bus can share a number. */
const MODES = Object.values(LineMode) as string[];

/** "9" before "10", "31" before "31A", "209" before "209 Б"; tram 4 before bus 4. */
const byNumber = (a: PlannerLine, b: PlannerLine) =>
  a.name.localeCompare(b.name, 'bg', { numeric: true }) ||
  MODES.indexOf(a.mode) - MODES.indexOf(b.mode);

/** The cities' lines, their stops and times. */
@Injectable()
export class TimetableService {
  private readonly logger = new Logger('Timetable');
  private readonly cache = new Map<CityId, { value: Catalogue; fetchedAt: number }>();
  /** Each line's trips on a day, by `line date`, for the bus positions polled every few seconds. */
  private readonly tripsCache = new Map<string, { trips: PlannerTrip[]; fetchedAt: number }>();

  constructor(
    private readonly planner: TripPlanner,
    private readonly clock: Clock,
  ) {}

  /** The days a city's timetable covers. */
  serviceRange(city: CityId): Promise<ServiceRange> {
    return this.guard(() => this.planner.serviceRange(city));
  }

  async lines(city: CityId, locale: Locale = Locale.Bg): Promise<LinesDto> {
    const { lines } = await this.catalogue(city);
    return { lines: lines.map(({ line, directions }) => summary(line, directions, locale)) };
  }

  async line(id: string, date?: string, locale: Locale = Locale.Bg): Promise<LineDetailDto> {
    const { city, entry } = await this.findLine(id);
    const { line, directions } = entry;
    const day = date ?? this.today(city);
    const covered = dateCovered(day, await this.serviceRange(city.id));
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
        to: feedName(direction.main.stops[direction.main.stops.length - 1]!, locale),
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

  /**
   * Where the line's vehicles should be now by the timetable: one
   * per trip that has left its first stop and not yet reached its last.
   */
  async vehicles(
    id: string,
    direction?: 0 | 1,
    locale: Locale = Locale.Bg,
  ): Promise<LineVehiclesDto> {
    const { city, catalogue, entry } = await this.findLine(id);
    const now = this.clock.now();
    const day = localDate(now, city.timeZone);
    const covered = dateCovered(day, await this.serviceRange(city.id));
    if (!covered) return { at: now, in_timetable: false, vehicles: [] };

    const trips = await this.tripsOn(id, day);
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
          next_stop: stop(pattern.stops[at.nextStop]!, locale),
          next_at: trip.calls[at.nextStop]!.at,
        },
      ];
    });
    return { at: now, in_timetable: true, vehicles };
  }

  async stopDepartures(
    stopId: string,
    query: { date?: string; line?: string; direction?: 0 | 1 },
    locale: Locale = Locale.Bg,
  ): Promise<StopDeparturesDto> {
    const city = cityOfId(stopId);
    const catalogue = city && (await this.catalogue(city.id));
    const found = catalogue?.stops.get(stopId);
    if (!city || !catalogue || !found)
      throw new ApiError(HttpStatus.NOT_FOUND, 'stop_not_found', 'There is no such stop.');
    const day = query.date ?? this.today(city);
    const covered = dateCovered(day, await this.serviceRange(city.id));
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
            mode: pattern.line.mode as LineMode,
            ...lineColors(pattern.line.color),
            direction: pattern.direction,
            to: feedName(pattern.last, locale),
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

  /** A line's trips on a day, kept for a few minutes: the app asks every few seconds. */
  private async tripsOn(lineId: string, day: string): Promise<PlannerTrip[]> {
    const key = `${lineId} ${day}`;
    const now = this.clock.now().getTime();
    const kept = this.tripsCache.get(key);
    if (kept && now - kept.fetchedAt < TRIPS_TTL_MS) return kept.trips;
    const trips = (await this.guard(() => this.planner.lineTrips(lineId, day))) ?? [];
    // Only today's are worth keeping; drop the rest so the map can't grow.
    for (const k of this.tripsCache.keys()) if (!k.endsWith(` ${day}`)) this.tripsCache.delete(k);
    this.tripsCache.set(key, { trips, fetchedAt: now });
    return trips;
  }

  private today(city: City): string {
    return localDate(this.clock.now(), city.timeZone);
  }

  /** The line and its city's catalogue, or 404. */
  private async findLine(id: string) {
    const city = cityOfId(id);
    const catalogue = city && (await this.catalogue(city.id));
    const entry = catalogue?.byId.get(id);
    if (!city || !catalogue || !entry)
      throw new ApiError(HttpStatus.NOT_FOUND, 'line_not_found', 'There is no such line.');
    return { city, catalogue, entry };
  }

  private async catalogue(city: CityId): Promise<Catalogue> {
    const now = this.clock.now().getTime();
    const kept = this.cache.get(city);
    if (kept && now - kept.fetchedAt < TTL_MS) return kept.value;
    const lines = (await this.guard(() => this.planner.lines(city))).sort(byNumber);
    const value: Catalogue = {
      lines: [],
      byId: new Map(),
      patterns: new Map(),
      stops: new Map(),
      linesAt: new Map(),
      paths: new Map(),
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
    this.cache.set(city, { value, fetchedAt: now });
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

function stop(s: PlannerStop, locale: Locale): StopDto {
  return { id: s.id, name: feedName(s, locale), lat: s.lat, lon: s.lon };
}

function summary(line: PlannerLine, directions: Direction[], locale: Locale): LineSummaryDto {
  const named = cityOfId(line.id)?.lineNameHasEnds ? namedEnds(line.longName) : undefined;
  const { from, to } = named ?? routeEnds(directions[0]!.main.stops);
  return {
    id: line.id,
    name: line.name,
    mode: line.mode as LineMode,
    ...lineColors(line.color),
    from: feedName(from, locale),
    to: feedName(to, locale),
  };
}

/** Five decimals: about a metre, plenty for a marker. */
function round(degrees: number): number {
  return Math.round(degrees * 1e5) / 1e5;
}
