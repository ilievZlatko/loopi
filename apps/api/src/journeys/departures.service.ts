import { HttpStatus, Injectable } from '@nestjs/common';

import { type City, cityAt } from '../cities/cities';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { distance, type Point } from '../common/geo';
import { TimeStatus } from '../live/live.dto';
import { LiveService } from '../live/live.service';
import { Locale } from '../users/user.dto';
import { type Catalogue, CatalogueService } from './catalogue.service';
import type { DepartureDto, NearbyDeparturesDto, NextDeparturesDto } from './lines.dto';
import { planParts } from './service-dates';
import { type DepartureFilter, type TimedDeparture, toDepartures, toStop } from './transit-dtos';

/** How far ahead to look: late in the evening the next departure is tomorrow's first. */
const AHEAD_MS = 24 * 60 * 60_000;
/** A vehicle expected a moment ago can still be on its way, so look back a little for those. */
const JUST_NOW_MS = 2 * 60_000;
/** For the ones that turn out to have passed early. */
const SPARE = 2;

/** What leaves next, from one stop or around a point. */
@Injectable()
export class DeparturesService {
  constructor(
    private readonly catalogue: CatalogueService,
    private readonly live: LiveService,
    private readonly clock: Clock,
  ) {}

  /** The point is only used to pick the stops: it's never kept or logged. */
  async nearby(
    point: Point,
    query: { stops: number; limit: number },
    locale: Locale = Locale.Bg,
  ): Promise<NearbyDeparturesDto> {
    const city = cityAt(point);
    if (!city) {
      throw new ApiError(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'outside_service_area',
        'The point is outside the cities Loopi serves.',
      );
    }
    const catalogue = await this.catalogue.of(city.id);
    const nearest = catalogue.boardable
      .map((stop) => ({ stop, metres: distance(point, stop) }))
      .sort((a, b) => a.metres - b.metres)
      .slice(0, query.stops);
    const next = await this.next(
      city,
      catalogue,
      nearest.map(({ stop }) => stop.id),
      query.limit,
      {},
      locale,
    );
    return {
      city: city.id,
      at: next.at,
      timetable_estimated: next.estimated,
      stops: nearest.map(({ stop, metres }) => ({
        stop: toStop(stop, locale),
        distance_meters: Math.round(metres),
        departures: next.departures.get(stop.id)!,
      })),
    };
  }

  async fromStop(
    stopId: string,
    query: DepartureFilter & { limit: number },
    locale: Locale = Locale.Bg,
  ): Promise<NextDeparturesDto> {
    const { city, catalogue, stop } = await this.catalogue.stop(stopId);
    const next = await this.next(city, catalogue, [stopId], query.limit, query, locale);
    return {
      stop: toStop(stop, locale),
      at: next.at,
      timetable_estimated: next.estimated,
      departures: next.departures.get(stopId)!,
    };
  }

  private async next(
    city: City,
    catalogue: Catalogue,
    stopIds: string[],
    limit: number,
    filter: DepartureFilter,
    locale: Locale,
  ): Promise<{ at: Date; estimated: boolean; departures: Map<string, DepartureDto[]> }> {
    const at = this.clock.now();
    const range = await this.catalogue.serviceRange(city.id);
    const until = new Date(at.getTime() + AHEAD_MS);
    // Two parts on the timetable's last day: today's own times, then an earlier week's.
    const parts = await Promise.all(
      planParts(at, until, range, city.timeZone).map(async (part) => {
        const from = new Date(part.planFrom.getTime() - (part.start === at ? JUST_NOW_MS : 0));
        const found = await this.catalogue.ask((planner) =>
          planner.nextDepartures(stopIds, from, part.planTo, limit + SPARE),
        );
        return { ...part, found };
      }),
    );

    const old = parts.filter((p) => p.offsetMs !== 0);
    let estimated = false;
    const departures = new Map<string, DepartureDto[]>();
    for (const id of stopIds) {
      const all = parts.flatMap(({ found, offsetMs }) =>
        (found.get(id) ?? []).flatMap((d): TimedDeparture[] => {
          if (offsetMs !== 0) {
            // An earlier week's time: nothing live can belong to it.
            const moved = new Date(d.at.getTime() + offsetMs);
            return moved < at
              ? []
              : [{ ...d, at: moved, real: { at: moved, status: TimeStatus.Estimated } }];
          }
          const real = this.live.stopTime(d.tripId, id, d.at);
          return real && (real.at >= at || real.status === TimeStatus.Live) ? [{ ...d, real }] : [];
        }),
      );
      const shown = toDepartures(all, id, catalogue, filter, locale).slice(0, limit);
      estimated ||= shown.some((d) =>
        old.some((p) => d.scheduled_time >= p.start && d.scheduled_time < p.end),
      );
      departures.set(id, shown);
    }
    return { at, estimated, departures };
  }
}
