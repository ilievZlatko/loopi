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

/** Why a plan has no answer, beyond simply finding no route. */
export class OutsideServiceAreaError extends Error {}
export class PlannerUnavailableError extends Error {}

/** Finds journeys. OpenTripPlanner in development and production. */
export abstract class TripPlanner {
  abstract plan(query: PlannerQuery): Promise<PlannerResult>;
  /** The dates the timetable covers. */
  abstract serviceRange(): Promise<ServiceRange>;
}
