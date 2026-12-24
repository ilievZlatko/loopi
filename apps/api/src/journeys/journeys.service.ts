import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { cityAt } from '../cities/cities';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { Locale } from '../users/user.dto';
import { inBestOrder } from './best-journey';
import { feedName } from './feed-names';
import {
  type JourneyDto,
  type JourneysDto,
  type LegDto,
  LegMode,
  type LegPlaceDto,
  type PlanJourneysDto,
  TimeMode,
} from './journeys.dto';
import { lineColors } from './line-colors';
import { planTime } from './service-dates';
import {
  OutsideServiceAreaError,
  type PlannerJourney,
  type PlannerLeg,
  type PlannerPlace,
  PlannerUnavailableError,
  TripPlanner,
} from './trip-planner';

/** Plans journeys with the trip planner and returns them in Loopi's format. */
@Injectable()
export class JourneysService {
  private readonly logger = new Logger('Journeys');

  constructor(
    private readonly planner: TripPlanner,
    private readonly clock: Clock,
  ) {}

  async plan(input: PlanJourneysDto): Promise<JourneysDto> {
    const locale = input.locale ?? Locale.Bg;
    const requested = input.time ? new Date(input.time) : this.clock.now();
    const city = cityAt(input.from);
    const destination = cityAt(input.to);
    if (!city || !destination) throw outsideServiceArea();
    if (city !== destination) {
      throw new ApiError(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'different_cities',
        'The start and the end are in different cities. Loopi plans within one city.',
      );
    }

    try {
      const range = await this.planner.serviceRange(city.id);
      const { planAt, offsetMs } = planTime(requested, range, city.timeZone);
      const result = await this.planner.plan({
        from: input.from,
        to: input.to,
        time: planAt,
        arriveBy: input.time_mode === TimeMode.Arrive,
        page: input.page,
      });

      const journeys = result.journeys.map((j) => ({
        journey: j,
        arrival: j.end.getTime(),
        transfers: j.transfers,
        walkDistance: j.walkDistance,
      }));
      // Later departures continue the list, so only the first page has a Best.
      const ordered = input.page
        ? journeys.sort((a, b) => a.arrival - b.arrival)
        : inBestOrder(journeys);

      return {
        journeys: ordered.map((j, i) =>
          toJourney(j.journey, offsetMs, locale, !input.page && i === 0),
        ),
        next_page: result.nextPage,
        timetable_estimated: offsetMs !== 0,
      };
    } catch (error) {
      if (error instanceof OutsideServiceAreaError) throw outsideServiceArea();
      if (error instanceof PlannerUnavailableError) {
        // The message names no places: locations are never logged.
        this.logger.warn(error.message);
        throw new ApiError(
          HttpStatus.SERVICE_UNAVAILABLE,
          'planner_unavailable',
          'Journey planning is not available right now.',
        );
      }
      throw error;
    }
  }
}

const outsideServiceArea = () =>
  new ApiError(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'outside_service_area',
    'The start or the end is outside the cities Loopi serves.',
  );

function toJourney(j: PlannerJourney, offsetMs: number, locale: Locale, best: boolean): JourneyDto {
  const legs = j.legs.map((leg) => toLeg(leg, offsetMs, locale));
  const walks = legs.filter((leg) => leg.mode === LegMode.Walk);
  return {
    departure_time: shift(j.start, offsetMs),
    arrival_time: shift(j.end, offsetMs),
    duration_seconds: seconds(j.start, j.end),
    transfers: j.transfers,
    walk_distance_meters: Math.round(j.walkDistance),
    walk_seconds: walks.reduce((sum, leg) => sum + leg.duration_seconds, 0),
    best,
    legs,
  };
}

function toLeg(leg: PlannerLeg, offsetMs: number, locale: Locale): LegDto {
  const place = (p: PlannerPlace): LegPlaceDto => ({
    stop_id: p.stopId ?? null,
    name: p.name === null ? null : feedName({ name: p.name, english: p.english }, locale),
    lat: p.lat,
    lon: p.lon,
  });
  return {
    mode: leg.mode as LegMode,
    departure_time: shift(leg.start, offsetMs),
    arrival_time: shift(leg.end, offsetMs),
    duration_seconds: seconds(leg.start, leg.end),
    distance_meters: Math.round(leg.distance),
    from: place(leg.from),
    to: place(leg.to),
    line: leg.line
      ? { id: leg.line.id, name: leg.line.name, ...lineColors(leg.line.color) }
      : undefined,
    trip_id: leg.tripId,
    headsign: leg.headsign ? feedName(leg.headsign, locale) : undefined,
    stops: leg.stops.map(place),
    geometry: leg.geometry,
  };
}

const shift = (d: Date, offsetMs: number) => new Date(d.getTime() + offsetMs);
const seconds = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 1000);
