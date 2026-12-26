import { CITIES, type CityId, city } from '../cities/cities';
import type { Clock } from '../common/clock';
import { localDate, type ServiceRange, startOfDay } from './service-dates';
import {
  OutsideServiceAreaError,
  type PlannerDeparture,
  type PlannerLeg,
  type PlannerLine,
  type PlannerPlace,
  type PlannerQuery,
  type PlannerResult,
  type PlannerStop,
  type PlannerTrip,
  PlannerUnavailableError,
  type RideMode,
  TIMETABLE_TTL_MS,
  TripPlanner,
  type TripTimes,
} from './trip-planner';

const PLAN = `
query Plan($from: PlanLabeledLocationInput!, $to: PlanLabeledLocationInput!,
           $time: PlanDateTimeInput!, $window: Duration, $after: String) {
  planConnection(origin: $from, destination: $to, dateTime: $time, searchWindow: $window, after: $after, first: 6) {
    routingErrors { code }
    pageInfo { endCursor }
    edges { node {
      start end walkDistance numberOfTransfers
      legs {
        mode transitLeg distance headsign
        start { scheduledTime estimated { time } } end { scheduledTime estimated { time } }
        from { lat lon stop { gtfsId name english: name(language: "en") } }
        to { lat lon stop { gtfsId name english: name(language: "en") } }
        route { gtfsId shortName color }
        trip { gtfsId arrivalStoptime { stop { name english: name(language: "en") } } }
        intermediateStops { gtfsId name english: name(language: "en") lat lon }
        legGeometry { points }
      }
    } }
  }
}`;

/** One trip of each service is enough to know the days the timetable covers. */
const SERVICES = `query Services($city: String!) { trips(feeds: [$city]) { gtfsId serviceId } }`;

const activeDates = (tripIds: string[]) =>
  `{ ${tripIds.map((id, i) => `t${i}: trip(id: ${JSON.stringify(id)}) { activeDates }`).join(' ')} }`;

const STOPS = `{ stops { gtfsId name english: name(language: "en") lat lon vehicleMode } }`;

interface OtpPlace {
  lat: number;
  lon: number;
  /** Null for the rider's own start and end. */
  stop: (OtpName & { gtfsId: string }) | null;
}

interface OtpName {
  name: string;
  /** The same as `name` when the feed has no translation. */
  english: string;
}

interface OtpLegTime {
  scheduledTime: string;
  /** Null without live data. */
  estimated: { time: string } | null;
}

export interface OtpLeg {
  mode: string;
  /** Whether it's a ride on a line. */
  transitLeg: boolean;
  distance: number;
  headsign: string | null;
  start: OtpLegTime;
  end: OtpLegTime;
  from: OtpPlace;
  to: OtpPlace;
  route: { gtfsId: string; shortName: string | null; color: string | null } | null;
  trip: { gtfsId: string; arrivalStoptime: { stop: OtpName | null } | null } | null;
  intermediateStops: OtpStop[] | null;
  legGeometry: { points: string } | null;
}

const LINES = `
query Lines($city: String!) {
  routes(feeds: [$city]) {
    gtfsId shortName longName mode color
    patterns { code stops { gtfsId name english: name(language: "en") lat lon } trips { gtfsId } patternGeometry { points } }
  }
}`;

// `stoptimesForDate` alone gives times on days the trip doesn't run, too.
const LINE_TRIPS = `
query LineTrips($id: String!, $day: LocalDate!, $date: String!) {
  route(id: $id) {
    patterns {
      code
      tripsOnServiceDate(serviceDate: $day) {
        trip {
          gtfsId
          stoptimesForDate(serviceDate: $date) { scheduledDeparture serviceDay stop { gtfsId } }
        }
      }
    }
  }
}`;

const STOP_DEPARTURES = `
query StopDepartures($id: String!, $date: String!) {
  stop(id: $id) {
    stoptimesForServiceDate(date: $date, omitNonPickups: true) {
      pattern { code }
      stoptimes { scheduledDeparture serviceDay trip { gtfsId } }
    }
  }
}`;

const NEXT_DEPARTURES = `
query NextDepartures($ids: [String]!, $start: Long!, $seconds: Int!, $count: Int!) {
  stops(ids: $ids) {
    gtfsId
    stoptimesForPatterns(
      startTime: $start, timeRange: $seconds, numberOfDepartures: $count, omitNonPickups: true
    ) {
      pattern { code }
      stoptimes { scheduledDeparture serviceDay trip { gtfsId } }
    }
  }
}`;

const tripTimes = (tripIds: string[]) =>
  `{ ${tripIds
    .map(
      (id, i) =>
        `t${i}: trip(id: ${JSON.stringify(id)}) { pattern { code } stoptimes { scheduledDeparture stop { gtfsId } } }`,
    )
    .join(' ')} }`;

interface OtpStop extends OtpName {
  gtfsId: string;
  lat: number;
  lon: number;
}

interface OtpStopTime {
  scheduledDeparture: number;
  serviceDay: number;
}

/** A stop's departures that run one pattern. */
interface OtpPatternDepartures {
  pattern: { code: string };
  stoptimes: (OtpStopTime & { trip: { gtfsId: string } })[];
}

const toDepartures = (patterns: OtpPatternDepartures[]): PlannerDeparture[] =>
  patterns.flatMap((p) =>
    p.stoptimes.map((st) => ({ tripId: st.trip.gtfsId, pattern: p.pattern.code, at: at(st) })),
  );

/** A time in a service day: seconds since its local midnight, which can pass 24:00. */
const at = (t: OtpStopTime) => new Date((t.serviceDay + t.scheduledDeparture) * 1000);
/** OpenTripPlanner's dates have no dashes. */
const otpDate = (date: string) => date.replaceAll('-', '');
const toStop = (s: OtpStop): PlannerStop => ({
  id: s.gtfsId,
  ...toName(s),
  lat: s.lat,
  lon: s.lon,
});

const toName = (n: OtpName) => ({
  name: n.name,
  english: n.english === n.name ? undefined : n.english,
});

/** OpenTripPlanner's names for the kinds of ride the cities have. */
const RIDES: Record<string, RideMode> = {
  SUBWAY: 'metro',
  TRAM: 'tram',
  TROLLEYBUS: 'trolleybus',
  BUS: 'bus',
};
const toRide = (mode: string): RideMode => RIDES[mode] ?? 'other';

interface OtpPlan {
  planConnection: {
    routingErrors: { code: string }[];
    pageInfo: { endCursor: string | null };
    edges: {
      node: {
        start: string;
        end: string;
        walkDistance: number;
        numberOfTransfers: number;
        legs: OtpLeg[];
      };
    }[];
  };
}

/** These mean A or B is somewhere the timetable and street map don't reach. */
const OUTSIDE = new Set(['OUTSIDE_BOUNDS', 'LOCATION_NOT_FOUND']);
/**
 * How many days before its own day a graph keeps: `transitServiceStart` in
 * deploy/otp/build-config.json. A year, so that a city whose timetable has ended
 * still has a last week to estimate from.
 */
export const GRAPH_DAYS_BACK = 365;
/** A wide search looks this far ahead: the most OpenTripPlanner allows. */
const WIDE_WINDOW = 'PT24H';
/** Services asked about in one request. */
const SERVICES_AT_ONCE = 200;
/** Trips asked about in one request: OpenTripPlanner refuses very long questions. */
const TRIPS_AT_ONCE = 200;

/** OpenTripPlanner's GTFS GraphQL API (`pnpm routing`). */
export class OtpTripPlanner extends TripPlanner {
  private readonly ranges = new Map<CityId, { value: ServiceRange; fetchedAt: number }>();

  constructor(
    private readonly url: string,
    private readonly clock: Clock,
    private readonly timeoutMs = 15_000,
  ) {
    super();
  }

  async plan(query: PlannerQuery): Promise<PlannerResult> {
    const point = (p: { lat: number; lon: number }) => ({
      location: { coordinate: { latitude: p.lat, longitude: p.lon } },
    });
    const iso = query.time.toISOString();
    const data = await this.request<OtpPlan>(PLAN, {
      from: point(query.from),
      to: point(query.to),
      time: query.arriveBy ? { latestArrival: iso } : { earliestDeparture: iso },
      window: query.wide ? WIDE_WINDOW : null,
      after: query.page ?? null,
    });
    const plan = data.planConnection;
    if (plan.routingErrors.some((e) => OUTSIDE.has(e.code))) throw new OutsideServiceAreaError();

    return {
      journeys: plan.edges.map(({ node }) => ({
        start: new Date(node.start),
        end: new Date(node.end),
        transfers: node.numberOfTransfers,
        walkDistance: node.walkDistance,
        legs: node.legs.map(toLeg),
      })),
      nextPage: plan.pageInfo.endCursor ?? undefined,
    };
  }

  /**
   * OpenTripPlanner only tells the range of the whole graph, where one city's
   * long timetable would hide that another's has ended. So this looks at the
   * days each of the city's services runs.
   */
  async serviceRange(cityId: CityId): Promise<ServiceRange> {
    const now = this.clock.now().getTime();
    const kept = this.ranges.get(cityId);
    if (kept && now - kept.fetchedAt < TIMETABLE_TTL_MS) return kept.value;

    const { trips } = await this.request<{ trips: { gtfsId: string; serviceId: string }[] }>(
      SERVICES,
      { city: cityId },
    );
    const sample = [...new Map(trips.map((t) => [t.serviceId, t.gtfsId])).values()];
    let first: string | undefined;
    let last: string | undefined;
    for (let i = 0; i < sample.length; i += SERVICES_AT_ONCE) {
      const answer = await this.request<Record<string, { activeDates: string[] } | null>>(
        activeDates(sample.slice(i, i + SERVICES_AT_ONCE)),
        {},
      );
      for (const date of Object.values(answer).flatMap((t) => t?.activeDates ?? [])) {
        if (first === undefined || date < first) first = date;
        if (last === undefined || date > last) last = date;
      }
    }
    if (first === undefined || last === undefined)
      throw new PlannerUnavailableError(`OpenTripPlanner has no timetable for ${cityId}`);

    const { timeZone } = city(cityId);
    const value = { start: startOfDay(first, timeZone), end: startOfDay(last, timeZone, 1) };
    this.ranges.set(cityId, { value, fetchedAt: now });
    return value;
  }

  /** OpenTripPlanner doesn't say when its graph was built, but the days it covers count from then. */
  async renewedOn(): Promise<string> {
    const { serviceTimeRange } = await this.request<{ serviceTimeRange: { start: number } }>(
      '{ serviceTimeRange { start } }',
      {},
    );
    const { timeZone } = CITIES[0]!;
    const first = localDate(new Date(serviceTimeRange.start * 1000), timeZone).replaceAll('-', '');
    return localDate(startOfDay(first, timeZone, GRAPH_DAYS_BACK), timeZone);
  }

  async stops(cityId: CityId): Promise<PlannerStop[]> {
    const data = await this.request<{
      stops: (OtpStop & { vehicleMode: string | null })[] | null;
    }>(STOPS, {});
    // Sofia's and Plovdiv's feeds list hundreds of stops no line calls at; those have no mode.
    return (data.stops ?? [])
      .filter((s) => s.gtfsId.startsWith(`${cityId}:`) && s.vehicleMode !== null)
      .map(toStop);
  }

  async lines(cityId: CityId): Promise<PlannerLine[]> {
    const data = await this.request<{
      routes: {
        gtfsId: string;
        shortName: string | null;
        longName: string | null;
        mode: string;
        color: string | null;
        patterns: {
          code: string;
          stops: OtpStop[];
          trips: { gtfsId: string }[];
          patternGeometry: { points: string } | null;
        }[];
      }[];
    }>(LINES, { city: cityId });
    return data.routes.map((r) => ({
      id: r.gtfsId,
      name: r.shortName ?? '',
      longName: r.longName ?? '',
      mode: toRide(r.mode),
      color: r.color ?? undefined,
      patterns: r.patterns.map((p) => ({
        code: p.code,
        stops: p.stops.map(toStop),
        trips: p.trips.length,
        geometry: p.patternGeometry?.points || undefined,
      })),
    }));
  }

  async lineTrips(lineId: string, date: string): Promise<PlannerTrip[] | undefined> {
    const data = await this.request<{
      route: {
        patterns: {
          code: string;
          tripsOnServiceDate: {
            trip: {
              gtfsId: string;
              stoptimesForDate: (OtpStopTime & { stop: { gtfsId: string } })[] | null;
            } | null;
          }[];
        }[];
      } | null;
    }>(LINE_TRIPS, { id: lineId, day: date, date: otpDate(date) });
    if (!data.route) return undefined;
    return data.route.patterns.flatMap((p) =>
      p.tripsOnServiceDate.flatMap(({ trip }) =>
        trip?.stoptimesForDate?.length
          ? [
              {
                id: trip.gtfsId,
                pattern: p.code,
                calls: trip.stoptimesForDate.map((st) => ({
                  stopId: st.stop.gtfsId,
                  at: at(st),
                })),
              },
            ]
          : [],
      ),
    );
  }

  async tripTimes(tripIds: string[]): Promise<Map<string, TripTimes>> {
    const found = new Map<string, TripTimes>();
    for (let i = 0; i < tripIds.length; i += TRIPS_AT_ONCE) {
      const ids = tripIds.slice(i, i + TRIPS_AT_ONCE);
      const answer = await this.request<
        Record<
          string,
          {
            pattern: { code: string } | null;
            stoptimes: { scheduledDeparture: number; stop: { gtfsId: string } }[] | null;
          } | null
        >
      >(tripTimes(ids), {});
      ids.forEach((id, n) => {
        const trip = answer[`t${n}`];
        if (!trip?.pattern || !trip.stoptimes?.length) return;
        found.set(id, {
          pattern: trip.pattern.code,
          calls: trip.stoptimes.map((s) => ({
            stopId: s.stop.gtfsId,
            seconds: s.scheduledDeparture,
          })),
        });
      });
    }
    return found;
  }

  async stopDepartures(stopId: string, date: string): Promise<PlannerDeparture[] | undefined> {
    const data = await this.request<{
      stop: { stoptimesForServiceDate: OtpPatternDepartures[] } | null;
    }>(STOP_DEPARTURES, { id: stopId, date: otpDate(date) });
    if (!data.stop) return undefined;
    return toDepartures(data.stop.stoptimesForServiceDate);
  }

  async nextDepartures(
    stopIds: string[],
    from: Date,
    to: Date,
    perPattern: number,
  ): Promise<Map<string, PlannerDeparture[]>> {
    const start = Math.floor(from.getTime() / 1000);
    const { stops } = await this.request<{
      stops: ({ gtfsId: string; stoptimesForPatterns: OtpPatternDepartures[] } | null)[];
    }>(NEXT_DEPARTURES, {
      ids: stopIds,
      start,
      seconds: Math.ceil(to.getTime() / 1000) - start,
      count: perPattern,
    });
    return new Map(
      stops
        .filter((s) => s !== null)
        // OpenTripPlanner counts the last second in, `to` is left out.
        .map((s) => [s.gtfsId, toDepartures(s.stoptimesForPatterns).filter((d) => d.at < to)]),
    );
  }

  private async request<T>(query: string, variables: object): Promise<T> {
    let response: Response;
    try {
      response = await fetch(this.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (cause) {
      throw new PlannerUnavailableError('OpenTripPlanner did not answer', { cause });
    }
    if (!response.ok)
      throw new PlannerUnavailableError(`OpenTripPlanner answered ${response.status}`);
    const body = (await response.json()) as { data?: T; errors?: { message: string }[] };
    if (body.errors?.length || !body.data) {
      throw new PlannerUnavailableError(
        `OpenTripPlanner: ${body.errors?.map((e) => e.message).join('; ') ?? 'no data'}`,
      );
    }
    return body.data;
  }
}

export function toLeg(leg: OtpLeg): PlannerLeg {
  const lastStop = leg.trip?.arrivalStoptime?.stop;
  const scheduled = {
    start: new Date(leg.start.scheduledTime),
    end: new Date(leg.end.scheduledTime),
  };
  return {
    mode: leg.transitLeg ? toRide(leg.mode) : 'walk',
    start: leg.start.estimated ? new Date(leg.start.estimated.time) : scheduled.start,
    end: leg.end.estimated ? new Date(leg.end.estimated.time) : scheduled.end,
    scheduled: leg.transitLeg ? scheduled : undefined,
    distance: leg.distance,
    from: toPlace(leg.from),
    to: toPlace(leg.to),
    line:
      leg.transitLeg && leg.route
        ? {
            id: leg.route.gtfsId,
            name: leg.route.shortName ?? '',
            color: leg.route.color ?? undefined,
          }
        : undefined,
    tripId: leg.trip?.gtfsId,
    // The last stop, as on a stop's departures. The feeds' own signs are uneven:
    // Varna's have the whole route, Plovdiv's a short name such as "А13".
    headsign: !leg.transitLeg
      ? undefined
      : lastStop
        ? toName(lastStop)
        : leg.headsign
          ? { name: leg.headsign }
          : undefined,
    stops: (leg.intermediateStops ?? []).map((s) => ({
      stopId: s.gtfsId,
      ...toName(s),
      lat: s.lat,
      lon: s.lon,
    })),
    geometry: leg.legGeometry?.points ?? '',
  };
}

function toPlace({ stop, lat, lon }: OtpPlace): PlannerPlace {
  return stop ? { stopId: stop.gtfsId, ...toName(stop), lat, lon } : { name: null, lat, lon };
}
