import type { Journey, Leg, Place } from '@loopi/api-client';
import { create } from 'zustand';

import type { JourneySort } from './journeys';
import type { LngLat } from './map-view';
import { meters, SNAP_METERS } from './trip-progress';

/** A or B: the rider's current location or a place they chose. */
export type Endpoint = { kind: 'current' } | { kind: 'place'; place: Place };

/** When to travel: now, leave at a time, or arrive by one. */
export type TravelTime = { mode: 'now' } | { mode: 'depart' | 'arrive'; at: Date };

export type Field = 'from' | 'to';

/** A journey the rider is on: shown on the map with their progress instead of the route sheet. */
export interface Travelling {
  journey: Journey;
  /** What B is called, for the last walk. */
  toLabel: string;
}

/** The ride the rider missed: Route options then show the ways on from where they are. */
export interface Missed {
  /** A missed bus, or the rider left the route and asked for a new one. */
  reason?: 'missed' | 'offRoute';
  line: string;
  /** The stop it left from. */
  stop: string;
  /** When they said so, in ms: waiting counts from here. */
  at: number;
}

interface TripState {
  /** The rider's location by default; its point is unknown until location is allowed. */
  from?: Endpoint;
  to?: Endpoint;
  when: TravelTime;
  sort: JourneySort;
  /** The journey open in Route details, by its place in the sorted list. */
  open?: number;
  setEndpoint(field: Field, endpoint: Endpoint): void;
  swap(): void;
  /** Back to the map home with nothing planned. */
  clear(): void;
  setWhen(when: TravelTime): void;
  setSort(sort: JourneySort): void;
  setOpen(index: number | undefined): void;
  /** The journey being travelled, once its ticket is bought. */
  travelling?: Travelling;
  /** The journey a ticket is being bought for; it starts when the purchase goes through. */
  buyingFor?: Travelling;
  setBuyingFor(trip: Travelling | undefined): void;
  /** Starts the journey the ticket was bought for, if any. */
  startBought(): void;
  /** Ends the trip and goes back to the map home. */
  endTrip(): void;
  /** Set after "I missed it" until the rider starts a trip or plans another. */
  missed?: Missed;
  /**
   * Ends the trip after a missed ride and plans again, now, to the same B:
   * from the stop, or from where the rider is when they've moved away from it.
   */
  missedRide(leg: Leg, stopLabel: string, position: LngLat | undefined, now: number): void;
  /** Ends the trip after the rider left the route and plans again, now, from where they are. */
  replanFromHere(now: number): void;
}

/** Where to plan from after missing `leg`: its stop, unless the rider is clearly elsewhere. */
export function missedFrom(leg: Leg, stopLabel: string, position: LngLat | undefined): Endpoint {
  const stop: LngLat = [leg.from.lon, leg.from.lat];
  if (position && meters(position, stop) > SNAP_METERS) return { kind: 'current' };
  return {
    kind: 'place',
    place: {
      id: `stop:${leg.from.lat},${leg.from.lon}`,
      name: leg.from.name ?? stopLabel,
      address: '',
      lat: leg.from.lat,
      lon: leg.from.lon,
    },
  };
}

/** What the rider is planning: A, B, when, and the chosen sort. Lives while the app runs. */
export const useTrip = create<TripState>((set, get) => ({
  from: { kind: 'current' },
  when: { mode: 'now' },
  sort: 'best',
  setEndpoint: (field, endpoint) => set({ [field]: endpoint, open: undefined, missed: undefined }),
  swap: () => set((s) => ({ from: s.to, to: s.from, open: undefined, missed: undefined })),
  clear: () =>
    set({
      travelling: undefined,
      from: { kind: 'current' },
      to: undefined,
      open: undefined,
      when: { mode: 'now' },
      sort: 'best',
      missed: undefined,
    }),
  setWhen: (when) => set({ when, open: undefined }),
  setSort: (sort) => set({ sort, open: undefined }),
  setOpen: (open) => set({ open }),
  setBuyingFor: (buyingFor) => set({ buyingFor }),
  startBought: () =>
    set((s) =>
      s.buyingFor
        ? { travelling: s.buyingFor, buyingFor: undefined, open: undefined, missed: undefined }
        : {},
    ),
  endTrip: () =>
    set({
      travelling: undefined,
      from: { kind: 'current' },
      to: undefined,
      open: undefined,
      when: { mode: 'now' },
      sort: 'best',
      missed: undefined,
    }),
  missedRide: (leg, stopLabel, position, now) => {
    const trip = get().travelling;
    if (!trip) return;
    const from = missedFrom(leg, stopLabel, position);
    set({
      ...replanned(get().to, trip),
      from,
      missed: {
        reason: 'missed',
        line: leg.line?.name ?? '',
        stop: from.kind === 'place' ? from.place.name : stopLabel,
        at: now,
      },
    });
  },
  replanFromHere: (now) => {
    const trip = get().travelling;
    if (!trip) return;
    set({
      ...replanned(get().to, trip),
      from: { kind: 'current' },
      missed: { reason: 'offRoute', line: '', stop: '', at: now },
    });
  },
}));

/** A new plan, now, to the trip's B: what both re-plans share. */
function replanned(to: Endpoint | undefined, trip: Travelling) {
  const end = trip.journey.legs.at(-1)?.to;
  return {
    travelling: undefined,
    to:
      to ??
      (end && {
        kind: 'place' as const,
        place: { id: 'trip-end', name: trip.toLabel, address: '', lat: end.lat, lon: end.lon },
      }),
    when: { mode: 'now' as const },
    sort: 'best' as const,
    open: undefined,
  };
}

/**
 * The rider's position, shared by the map, place search and the live trip,
 * with how sure the phone is of it (`accuracy`, metres) and when it was
 * taken (`at`, ms). Never leaves the phone except as A or B.
 */
export const useRiderPosition = create<{ position?: LngLat; accuracy?: number; at?: number }>(
  () => ({}),
);

/** The point to plan from or to, or undefined when it isn't known yet. */
export function endpointPoint(
  endpoint: Endpoint | undefined,
  position: LngLat | undefined,
): { lat: number; lon: number } | undefined {
  if (!endpoint) return undefined;
  if (endpoint.kind === 'place') return { lat: endpoint.place.lat, lon: endpoint.place.lon };
  return position ? { lat: position[1], lon: position[0] } : undefined;
}

/** What a field shows: the place's name, "Current location", or nothing yet. */
export function endpointLabel(
  endpoint: Endpoint | undefined,
  hasLocation: boolean,
  currentLocation: string,
): string | undefined {
  if (!endpoint) return undefined;
  if (endpoint.kind === 'place') return endpoint.place.name;
  return hasLocation ? currentLocation : undefined;
}
