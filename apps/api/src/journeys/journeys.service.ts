import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { cityAt } from '../cities/cities';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { TimeStatus } from '../live/live.dto';
import { LiveService, type StopTime } from '../live/live.service';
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

/** More than an hour on foot isn't a way anyone asks a transport app for, in metres. */
const LONGEST_WALK = 5000;
/** So short a walk that no ride is needed, in metres. */
const EASY_WALK = 1500;

/** Plans journeys with the trip planner and returns them in Loopi's format. */
@Injectable()
export class JourneysService {
  private readonly logger = new Logger('Journeys');

  constructor(
    private readonly planner: TripPlanner,
    private readonly live: LiveService,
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

    const arriveBy = input.time_mode === TimeMode.Arrive;
    try {
      const range = await this.planner.serviceRange(city.id);
      const { planAt, offsetMs } = planTime(requested, range, city.timeZone);
      const query = {
        from: input.from,
        to: input.to,
        time: planAt,
        arriveBy,
        page: input.page,
      };
      let result = await this.planner.plan(query);
      // At night the next hours can be empty: then the first ways of the next day.
      if (!input.page && !arriveBy && !hasGoodWay(result.journeys)) {
        result = await this.planner.plan({ ...query, wide: true });
      }

      const estimated = offsetMs !== 0;
      const timed = result.journeys
        .filter(isSensible)
        .map((j) => this.withLiveTimes(j, estimated))
        .filter((j) => j !== undefined);
      const journeys = timed.map((j) => ({
        journey: j,
        time: arriveBy ? -j.start.getTime() : j.end.getTime(),
        duration: j.end.getTime() - j.start.getTime(),
        transfers: j.transfers,
        walkDistance: j.walkDistance,
      }));
      // Later departures continue the list, so only the first page has a Best.
      const ordered = input.page ? journeys.sort((a, b) => a.time - b.time) : inBestOrder(journeys);

      return {
        journeys: ordered.map((j, i) =>
          toJourney(j.journey, offsetMs, locale, !input.page && i === 0),
        ),
        next_page: result.nextPage,
        timetable_estimated: estimated,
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

  /**
   * The journey with how we know each ride's times. The planner has the same
   * delays, up to 15 seconds older. Undefined when a ride can't be caught any
   * more: it has just passed or is cancelled.
   */
  private withLiveTimes(j: PlannerJourney, estimated: boolean): TimedJourney | undefined {
    const legs: TimedLeg[] = [];
    for (const leg of j.legs) {
      if (!leg.scheduled || !leg.tripId || !leg.from.stopId) {
        legs.push(leg);
        continue;
      }
      if (estimated) {
        legs.push({
          ...leg,
          ...leg.scheduled,
          real: { at: leg.start, status: TimeStatus.Estimated },
        });
        continue;
      }
      const real = this.live.stopTime(leg.tripId, leg.from.stopId, leg.scheduled.start);
      if (!real) return undefined;
      if (real.status !== TimeStatus.Scheduled) {
        legs.push({ ...leg, real });
      } else if (this.live.trip(leg.tripId) && isDelayed(leg, leg.scheduled)) {
        // The planner heard of a delay a few seconds before or after us. The other
        // legs are planned with it, so it stays.
        legs.push({ ...leg, real: { at: leg.start, status: TimeStatus.Estimated } });
      } else {
        // Without fresh news, a delay is one the planner hasn't forgotten yet.
        legs.push({ ...leg, ...leg.scheduled, real });
      }
    }
    return {
      ...j,
      start: legs[0]?.start ?? j.start,
      end: legs[legs.length - 1]?.end ?? j.end,
      legs,
    };
  }
}

interface TimedLeg extends PlannerLeg {
  /** Only on rides. */
  real?: StopTime;
}

interface TimedJourney extends PlannerJourney {
  legs: TimedLeg[];
}

const outsideServiceArea = () =>
  new ApiError(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'outside_service_area',
    'The start or the end is outside the cities Loopi serves.',
  );

function toJourney(j: TimedJourney, offsetMs: number, locale: Locale, best: boolean): JourneyDto {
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

function toLeg(leg: TimedLeg, offsetMs: number, locale: Locale): LegDto {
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
    ...(leg.real && leg.scheduled
      ? {
          status: leg.real.status,
          scheduled_departure_time: shift(leg.scheduled.start, offsetMs),
          scheduled_arrival_time: shift(leg.scheduled.end, offsetMs),
          vehicle_id: leg.real.vehicle?.id,
          seen_at: leg.real.vehicle?.seenAt,
        }
      : {}),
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

const isSensible = (j: PlannerJourney) => j.walkDistance <= LONGEST_WALK;
const hasGoodWay = (journeys: PlannerJourney[]) =>
  journeys.some(
    (j) => isSensible(j) && (j.walkDistance <= EASY_WALK || j.legs.some((l) => l.line)),
  );
const isDelayed = (leg: PlannerLeg, scheduled: { start: Date; end: Date }) =>
  leg.start.getTime() !== scheduled.start.getTime() ||
  leg.end.getTime() !== scheduled.end.getTime();
const shift = (d: Date, offsetMs: number) => new Date(d.getTime() + offsetMs);
const seconds = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 1000);
