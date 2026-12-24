import { type CityId, city } from '../cities/cities';
import type { Clock } from '../common/clock';
import { type ServiceRange, startOfDay } from './service-dates';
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
  TripPlanner,
} from './trip-planner';

const PLAN = `
query Plan($from: PlanLabeledLocationInput!, $to: PlanLabeledLocationInput!,
           $time: PlanDateTimeInput!, $after: String) {
  planConnection(origin: $from, destination: $to, dateTime: $time, after: $after, first: 6,
                 modes: { transit: { transit: [{ mode: BUS }, { mode: TROLLEYBUS }] } }) {
    routingErrors { code }
    pageInfo { endCursor }
    edges { node {
      start end walkDistance numberOfTransfers
      legs {
        mode distance headsign
        start { scheduledTime } end { scheduledTime }
        from { name lat lon stop { gtfsId } }
        to { name lat lon stop { gtfsId } }
        route { shortName color textColor }
        intermediateStops { name lat lon }
        legGeometry { points }
      }
    } }
  }
}`;

/** One trip of each service is enough to know the days the timetable covers. */
const SERVICES = `query Services($city: String!) { trips(feeds: [$city]) { gtfsId serviceId } }`;

const activeDates = (tripIds: string[]) =>
  `{ ${tripIds.map((id, i) => `t${i}: trip(id: ${JSON.stringify(id)}) { activeDates }`).join(' ')} }`;

const STOPS = `{ stops { gtfsId name lat lon } }`;

interface OtpPlace {
  name: string;
  lat: number;
  lon: number;
  stop: { gtfsId: string } | null;
}

interface OtpLeg {
  mode: string;
  distance: number;
  headsign: string | null;
  start: { scheduledTime: string };
  end: { scheduledTime: string };
  from: OtpPlace;
  to: OtpPlace;
  route: { shortName: string | null; color: string | null; textColor: string | null } | null;
  intermediateStops: { name: string; lat: number; lon: number }[] | null;
  legGeometry: { points: string } | null;
}

const LINES = `
query Lines($city: String!) {
  routes(feeds: [$city]) {
    gtfsId shortName longName mode color
    patterns { code stops { gtfsId name lat lon } trips { gtfsId } patternGeometry { points } }
  }
}`;

const LINE_TRIPS = `
query LineTrips($id: String!, $date: String!) {
  route(id: $id) {
    patterns {
      code
      trips { stoptimesForDate(serviceDate: $date) { scheduledDeparture serviceDay stop { gtfsId } } }
    }
  }
}`;

const STOP_DEPARTURES = `
query StopDepartures($id: String!, $date: String!) {
  stop(id: $id) {
    stoptimesForServiceDate(date: $date, omitNonPickups: true) {
      pattern { code }
      stoptimes { scheduledDeparture serviceDay }
    }
  }
}`;

interface OtpStop {
  gtfsId: string;
  name: string;
  lat: number;
  lon: number;
}

interface OtpStopTime {
  scheduledDeparture: number;
  serviceDay: number;
}

/** A time in a service day: seconds since its local midnight, which can pass 24:00. */
const at = (t: OtpStopTime) => new Date((t.serviceDay + t.scheduledDeparture) * 1000);
/** OpenTripPlanner's dates have no dashes. */
const otpDate = (date: string) => date.replaceAll('-', '');
const toStop = (s: OtpStop): PlannerStop => ({
  id: s.gtfsId,
  name: s.name,
  lat: s.lat,
  lon: s.lon,
});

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
const RANGE_TTL_MS = 60 * 60_000;
/** Services asked about in one request. */
const SERVICES_AT_ONCE = 200;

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
    if (kept && now - kept.fetchedAt < RANGE_TTL_MS) return kept.value;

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

  async stops(cityId: CityId): Promise<PlannerStop[]> {
    const data = await this.request<{
      stops: { gtfsId: string; name: string; lat: number; lon: number }[] | null;
    }>(STOPS, {});
    return (data.stops ?? []).filter((s) => s.gtfsId.startsWith(`${cityId}:`)).map(toStop);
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
    return data.routes
      .filter((r) => r.mode === 'BUS' || r.mode === 'TROLLEYBUS')
      .map((r) => ({
        id: r.gtfsId,
        name: r.shortName ?? '',
        longName: r.longName ?? '',
        mode: r.mode === 'TROLLEYBUS' ? 'trolleybus' : 'bus',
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
          trips: { stoptimesForDate: (OtpStopTime & { stop: { gtfsId: string } })[] }[];
        }[];
      } | null;
    }>(LINE_TRIPS, { id: lineId, date: otpDate(date) });
    if (!data.route) return undefined;
    return data.route.patterns.flatMap((p) =>
      p.trips
        .filter((t) => t.stoptimesForDate.length > 0)
        .map((t) => ({
          pattern: p.code,
          calls: t.stoptimesForDate.map((st) => ({ stopId: st.stop.gtfsId, at: at(st) })),
        })),
    );
  }

  async stopDepartures(stopId: string, date: string): Promise<PlannerDeparture[] | undefined> {
    const data = await this.request<{
      stop: {
        stoptimesForServiceDate: { pattern: { code: string }; stoptimes: OtpStopTime[] }[];
      } | null;
    }>(STOP_DEPARTURES, { id: stopId, date: otpDate(date) });
    if (!data.stop) return undefined;
    return data.stop.stoptimesForServiceDate.flatMap((p) =>
      p.stoptimes.map((st) => ({ pattern: p.pattern.code, at: at(st) })),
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

function toLeg(leg: OtpLeg): PlannerLeg {
  const mode = leg.mode === 'TROLLEYBUS' ? 'trolleybus' : leg.mode === 'BUS' ? 'bus' : 'walk';
  return {
    mode,
    start: new Date(leg.start.scheduledTime),
    end: new Date(leg.end.scheduledTime),
    distance: leg.distance,
    from: toPlace(leg.from),
    to: toPlace(leg.to),
    line:
      mode !== 'walk' && leg.route
        ? {
            name: leg.route.shortName ?? '',
            color: leg.route.color ?? undefined,
            textColor: leg.route.textColor ?? undefined,
          }
        : undefined,
    headsign: mode !== 'walk' ? (leg.headsign ?? undefined) : undefined,
    stops: (leg.intermediateStops ?? []).map((s) => ({ name: s.name, lat: s.lat, lon: s.lon })),
    geometry: leg.legGeometry?.points ?? '',
  };
}

function toPlace(place: OtpPlace): PlannerPlace {
  // OpenTripPlanner names the rider's own points "Origin" and "Destination".
  return { name: place.stop ? place.name : null, lat: place.lat, lon: place.lon };
}
