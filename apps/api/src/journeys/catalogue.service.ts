import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { type City, type CityId, cityOfId } from '../cities/cities';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { LineMode } from './lines.dto';
import type { ServiceRange } from './service-dates';
import { type Direction, splitDirections } from './timetable';
import {
  type PlannerLine,
  type PlannerPattern,
  type PlannerStop,
  PlannerUnavailableError,
  TripPlanner,
} from './trip-planner';
import { type PlacedPath, placeStops } from './vehicles';

/** Lines change only with a new timetable, so they're kept for an hour. */
const TTL_MS = 60 * 60_000;

export interface CatalogueLine {
  line: PlannerLine;
  directions: Direction[];
}

export interface CataloguePattern {
  line: PlannerLine;
  pattern: PlannerPattern;
  direction: 0 | 1;
  last: PlannerStop;
}

/** A city's lines and stops, and how they belong together. */
export interface Catalogue {
  /** In number order. */
  lines: CatalogueLine[];
  byId: Map<string, CatalogueLine>;
  /** What each pattern is: its line, which way it goes and where it ends. */
  patterns: Map<string, CataloguePattern>;
  stops: Map<string, PlannerStop>;
  /** The stops a rider can leave from: not the ones where every trip ends. */
  boardable: PlannerStop[];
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

/** Every city's lines and stops, kept in memory, and the way to ask the planner about them. */
@Injectable()
export class CatalogueService {
  private readonly logger = new Logger('Timetable');
  private readonly cache = new Map<CityId, { value: Catalogue; fetchedAt: number }>();

  constructor(
    private readonly planner: TripPlanner,
    private readonly clock: Clock,
  ) {}

  /** The days a city's timetable covers. */
  serviceRange(city: CityId): Promise<ServiceRange> {
    return this.ask((planner) => planner.serviceRange(city));
  }

  /** The line and its city's catalogue, or 404. */
  async line(id: string): Promise<{ city: City; catalogue: Catalogue; entry: CatalogueLine }> {
    const city = cityOfId(id);
    const catalogue = city && (await this.of(city.id));
    const entry = catalogue?.byId.get(id);
    if (!city || !catalogue || !entry)
      throw new ApiError(HttpStatus.NOT_FOUND, 'line_not_found', 'There is no such line.');
    return { city, catalogue, entry };
  }

  /** The stop and its city's catalogue, or 404. */
  async stop(id: string): Promise<{ city: City; catalogue: Catalogue; stop: PlannerStop }> {
    const city = cityOfId(id);
    const catalogue = city && (await this.of(city.id));
    const stop = catalogue?.stops.get(id);
    if (!city || !catalogue || !stop)
      throw new ApiError(HttpStatus.NOT_FOUND, 'stop_not_found', 'There is no such stop.');
    return { city, catalogue, stop };
  }

  async of(city: CityId): Promise<Catalogue> {
    const now = this.clock.now().getTime();
    const kept = this.cache.get(city);
    if (kept && now - kept.fetchedAt < TTL_MS) return kept.value;
    const value = build((await this.ask((planner) => planner.lines(city))).sort(byNumber));
    this.cache.set(city, { value, fetchedAt: now });
    return value;
  }

  /** Asks the planner. When it's down, the client gets `planner_unavailable`. */
  async ask<T>(call: (planner: TripPlanner) => Promise<T>): Promise<T> {
    try {
      return await call(this.planner);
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

/** A pattern's stops placed along its path, worked out once. */
export function pathOf(catalogue: Catalogue, pattern: PlannerPattern): PlacedPath {
  let path = catalogue.paths.get(pattern.code);
  if (!path) {
    path = placeStops(pattern.stops, pattern.geometry);
    catalogue.paths.set(pattern.code, path);
  }
  return path;
}

function build(lines: PlannerLine[]): Catalogue {
  const value: Catalogue = {
    lines: [],
    byId: new Map(),
    patterns: new Map(),
    stops: new Map(),
    boardable: [],
    linesAt: new Map(),
    paths: new Map(),
  };
  const boardable = new Set<string>();
  for (const line of lines) {
    const directions = splitDirections(line.patterns);
    if (directions.length === 0) continue;
    const entry = { line, directions };
    value.lines.push(entry);
    value.byId.set(line.id, entry);
    for (const direction of directions) {
      for (const code of direction.codes) {
        const pattern = line.patterns.find((p) => p.code === code)!;
        const last = pattern.stops[pattern.stops.length - 1]!;
        value.patterns.set(code, { line, pattern, direction: direction.id, last });
        for (const s of pattern.stops) {
          value.stops.set(s.id, s);
          if (s.id !== last.id) boardable.add(s.id);
          const at = value.linesAt.get(s.id) ?? new Set<string>();
          at.add(line.id);
          value.linesAt.set(s.id, at);
        }
      }
    }
  }
  value.boardable = [...boardable].map((id) => value.stops.get(id)!);
  return value;
}
