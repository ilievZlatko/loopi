import { type Area, CityId } from '../src/cities/cities';
import {
  type LiveAlert,
  LiveFeed,
  type LiveTrip,
  type LiveVehicle,
  type Published,
} from '../src/live/live-feed';
import type { GeoPlace, GeoPoint } from '../src/places/geocoder';
import { Geocoder } from '../src/places/geocoder';
import type { ServiceRange } from '../src/journeys/service-dates';
import {
  type PlannerDeparture,
  type PlannerLine,
  type PlannerQuery,
  type PlannerResult,
  type PlannerStop,
  type PlannerTrip,
  TripPlanner,
  type TripTimes,
} from '../src/journeys/trip-planner';
import type { Locale } from '../src/users/user.dto';
import { type FetchedPhoto, ProfilePhotos } from '../src/auth/profile-photos';

/** A trip planner that answers what the test sets, and remembers what it was asked. */
export class FakeTripPlanner extends TripPlanner {
  result: PlannerResult = { journeys: [] };
  /** What it finds when it looks a whole day ahead, when that is something else. */
  wideResult?: PlannerResult;
  error?: Error;
  range: ServiceRange = {
    start: new Date('2026-08-13T00:00:00+03:00'),
    end: new Date('2027-01-01T00:00:00+02:00'),
  };
  /** Cities whose timetable covers other days. */
  readonly ranges = new Map<CityId, ServiceRange>();
  renewed = '2026-12-07';
  readonly queries: PlannerQuery[] = [];
  stopList: PlannerStop[] = [];
  stopCalls = 0;
  lineList: PlannerLine[] = [];
  lineCalls = 0;
  /** Trips by line ID and date. */
  trips = new Map<string, PlannerTrip[]>();
  /** Departures by stop ID and date. */
  departures = new Map<string, PlannerDeparture[]>();

  /** Timetables by trip ID. */
  times = new Map<string, TripTimes>();
  timesCalls: string[][] = [];

  readonly nextCalls: { stopIds: string[]; from: Date; to: Date; perPattern: number }[] = [];

  async plan(query: PlannerQuery): Promise<PlannerResult> {
    this.queries.push(query);
    if (this.error) throw this.error;
    return (query.wide && this.wideResult) || this.result;
  }

  async serviceRange(city: CityId): Promise<ServiceRange> {
    if (this.error) throw this.error;
    return this.ranges.get(city) ?? this.range;
  }

  async renewedOn(): Promise<string> {
    if (this.error) throw this.error;
    return this.renewed;
  }

  async stops(city: CityId): Promise<PlannerStop[]> {
    this.stopCalls++;
    if (this.error) throw this.error;
    return this.stopList.filter((s) => s.id.startsWith(`${city}:`));
  }

  async lines(city: CityId): Promise<PlannerLine[]> {
    this.lineCalls++;
    if (this.error) throw this.error;
    return this.lineList.filter((l) => l.id.startsWith(`${city}:`));
  }

  async lineTrips(lineId: string, date: string): Promise<PlannerTrip[] | undefined> {
    if (this.error) throw this.error;
    if (!this.lineList.some((l) => l.id === lineId)) return undefined;
    return this.trips.get(`${lineId} ${date}`) ?? [];
  }

  async nextDepartures(
    stopIds: string[],
    from: Date,
    to: Date,
    perPattern: number,
  ): Promise<Map<string, PlannerDeparture[]>> {
    if (this.error) throw this.error;
    this.nextCalls.push({ stopIds, from, to, perPattern });
    const all = [...this.departures].map(([key, found]) => ({ stop: key.split(' ')[0]!, found }));
    return new Map(
      stopIds.map((id) => [
        id,
        all
          .filter((d) => d.stop === id)
          .flatMap((d) => d.found)
          .filter((d) => d.at >= from && d.at < to),
      ]),
    );
  }

  async tripTimes(tripIds: string[]): Promise<Map<string, TripTimes>> {
    if (this.error) throw this.error;
    this.timesCalls.push(tripIds);
    return new Map([...this.times].filter(([id]) => tripIds.includes(id)));
  }

  async stopDepartures(stopId: string, date: string): Promise<PlannerDeparture[] | undefined> {
    if (this.error) throw this.error;
    return this.departures.get(`${stopId} ${date}`) ?? [];
  }
}

/** Sofia's live feed, saying what the test sets. The test calls `refresh()` on `LiveService`. */
export class FakeLiveFeed extends LiveFeed {
  readonly city = CityId.Sofia;
  at = new Date(0);
  tripList: LiveTrip[] = [];
  vehicleList: LiveVehicle[] = [];
  alertList: LiveAlert[] = [];
  error?: Error;

  trips(): Promise<Published<LiveTrip>> {
    return this.publish(this.tripList);
  }

  vehicles(): Promise<Published<LiveVehicle>> {
    return this.publish(this.vehicleList);
  }

  alerts(): Promise<Published<LiveAlert>> {
    return this.publish(this.alertList);
  }

  private async publish<T>(items: T[]): Promise<Published<T>> {
    if (this.error) throw this.error;
    return { at: this.at, items };
  }
}

/** A geocoder that answers what the test sets, and counts its calls. */
export class FakeGeocoder extends Geocoder {
  places: GeoPlace[] = [];
  error?: Error;
  calls = 0;
  lastNear?: GeoPoint;
  lastArea?: Area;

  async search(_text: string, _locale: Locale, area: Area, near?: GeoPoint): Promise<GeoPlace[]> {
    this.lastArea = area;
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

/** Google's photos, in tests: answers a tiny JPEG for any address it was given. */
export class FakeProfilePhotos extends ProfilePhotos {
  readonly jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
  readonly fetched: string[] = [];
  photos = new Set<string>();

  async fetch(url: string): Promise<FetchedPhoto | undefined> {
    this.fetched.push(url);
    return this.photos.has(url) ? { image: this.jpeg, contentType: 'image/jpeg' } : undefined;
  }
}
