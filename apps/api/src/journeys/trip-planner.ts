import type { CityId } from '../cities/cities';
import type { ServiceRange } from './service-dates';

export interface PlannerPoint {
  lat: number;
  lon: number;
}

export interface PlannerQuery {
  from: PlannerPoint;
  to: PlannerPoint;
  time: Date;
  arriveBy: boolean;
  /** The planner's own cursor, for the next page. */
  page?: string;
}

export interface PlannerPlace {
  /** Null for a point that isn't a stop. */
  name: string | null;
  lat: number;
  lon: number;
}

export interface PlannerLeg {
  mode: 'walk' | 'bus' | 'trolleybus';
  start: Date;
  end: Date;
  distance: number;
  from: PlannerPlace;
  to: PlannerPlace;
  line?: { name: string; color?: string; textColor?: string };
  headsign?: string;
  stops: PlannerPlace[];
  geometry: string;
}

export interface PlannerJourney {
  start: Date;
  end: Date;
  transfers: number;
  walkDistance: number;
  legs: PlannerLeg[];
}

export interface PlannerResult {
  journeys: PlannerJourney[];
  nextPage?: string;
}

/** A stop in the timetable. */
export interface PlannerStop {
  /** Starts with its city: `varna:1000`. */
  id: string;
  /** As the feed has it: Bulgarian and Latin, see `feedName`. */
  name: string;
  lat: number;
  lon: number;
}

/** One way a line runs: its stops in order, and how many trips use it in the whole timetable. */
export interface PlannerPattern {
  code: string;
  stops: PlannerStop[];
  trips: number;
  /** The path the pattern drives, as an encoded polyline (precision 5). */
  geometry?: string;
}

/** A bus or trolleybus line with every way it runs. */
export interface PlannerLine {
  id: string;
  /** The line number. */
  name: string;
  /** As the feed has it, such as "From - To / From - To". */
  longName: string;
  mode: 'bus' | 'trolleybus';
  color?: string;
  patterns: PlannerPattern[];
}

/** A trip that runs on the day asked for, with its times at each stop. */
export interface PlannerTrip {
  pattern: string;
  calls: { stopId: string; at: Date }[];
}

/** A departure from a stop on the day asked for. */
export interface PlannerDeparture {
  pattern: string;
  at: Date;
}

/** Why a plan has no answer, beyond simply finding no route. */
export class OutsideServiceAreaError extends Error {}
export class PlannerUnavailableError extends Error {}

/** Finds journeys and knows the timetable's stops, lines and times. OpenTripPlanner in development and production. */
export abstract class TripPlanner {
  abstract plan(query: PlannerQuery): Promise<PlannerResult>;
  /** Every stop in the city's timetable. */
  abstract stops(city: CityId): Promise<PlannerStop[]>;
  /** The city's bus and trolleybus lines, with their patterns. */
  abstract lines(city: CityId): Promise<PlannerLine[]>;
  /** The line's trips on a service day (`YYYY-MM-DD`, local). Undefined for an unknown line. */
  abstract lineTrips(lineId: string, date: string): Promise<PlannerTrip[] | undefined>;
  /** Departures from a stop on a service day (`YYYY-MM-DD`, local). Undefined for an unknown stop. */
  abstract stopDepartures(stopId: string, date: string): Promise<PlannerDeparture[] | undefined>;
  /** The dates the city's timetable covers. Each city's ends on its own day. */
  abstract serviceRange(city: CityId): Promise<ServiceRange>;
}
