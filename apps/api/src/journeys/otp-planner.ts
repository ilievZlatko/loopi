import type { Clock } from '../common/clock';
import type { ServiceRange } from './service-dates';
import {
  OutsideServiceAreaError,
  type PlannerLeg,
  type PlannerPlace,
  type PlannerQuery,
  type PlannerResult,
  type PlannerStop,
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

const SERVICE_RANGE = `{ serviceTimeRange { start end } }`;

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

/** OpenTripPlanner's GTFS GraphQL API (`pnpm routing`). */
export class OtpTripPlanner extends TripPlanner {
  private range?: { value: ServiceRange; fetchedAt: number };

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

  async serviceRange(): Promise<ServiceRange> {
    const now = this.clock.now().getTime();
    if (this.range && now - this.range.fetchedAt < RANGE_TTL_MS) return this.range.value;
    const data = await this.request<{ serviceTimeRange: { start: number; end: number } }>(
      SERVICE_RANGE,
      {},
    );
    const value = {
      start: new Date(data.serviceTimeRange.start * 1000),
      end: new Date(data.serviceTimeRange.end * 1000),
    };
    this.range = { value, fetchedAt: now };
    return value;
  }

  async stops(): Promise<PlannerStop[]> {
    const data = await this.request<{
      stops: { gtfsId: string; name: string; lat: number; lon: number }[] | null;
    }>(STOPS, {});
    return (data.stops ?? []).map((s) => ({ id: s.gtfsId, name: s.name, lat: s.lat, lon: s.lon }));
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
