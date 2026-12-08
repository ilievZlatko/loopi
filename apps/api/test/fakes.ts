import type { GeoPlace, GeoPoint } from '../src/places/geocoder';
import { Geocoder } from '../src/places/geocoder';
import type { ServiceRange } from '../src/journeys/service-dates';
import {
  type PlannerQuery,
  type PlannerResult,
  type PlannerStop,
  TripPlanner,
} from '../src/journeys/trip-planner';
import type { Locale } from '../src/users/user.dto';

/** A trip planner that answers what the test sets, and remembers what it was asked. */
export class FakeTripPlanner extends TripPlanner {
  result: PlannerResult = { journeys: [] };
  error?: Error;
  range: ServiceRange = {
    start: new Date('2026-08-13T00:00:00+03:00'),
    end: new Date('2027-01-01T00:00:00+02:00'),
  };
  readonly queries: PlannerQuery[] = [];
  stopList: PlannerStop[] = [];
  stopCalls = 0;

  async plan(query: PlannerQuery): Promise<PlannerResult> {
    this.queries.push(query);
    if (this.error) throw this.error;
    return this.result;
  }

  async serviceRange(): Promise<ServiceRange> {
    return this.range;
  }

  async stops(): Promise<PlannerStop[]> {
    this.stopCalls++;
    if (this.error) throw this.error;
    return this.stopList;
  }
}

/** A geocoder that answers what the test sets, and counts its calls. */
export class FakeGeocoder extends Geocoder {
  places: GeoPlace[] = [];
  error?: Error;
  calls = 0;
  lastNear?: GeoPoint;

  async search(_text: string, _locale: Locale, near?: GeoPoint): Promise<GeoPlace[]> {
    this.calls++;
    this.lastNear = near;
    if (this.error) throw this.error;
    return this.places;
  }

  async reverse(): Promise<GeoPlace | null> {
    this.calls++;
    if (this.error) throw this.error;
    return this.places[0] ?? null;
  }
}
