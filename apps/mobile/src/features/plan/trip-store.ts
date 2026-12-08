import type { Journey, Place } from '@loopi/api-client';
import { create } from 'zustand';

import type { JourneySort } from './journeys';
import type { LngLat } from './map-view';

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
}

/** What the rider is planning: A, B, when, and the chosen sort. Lives while the app runs. */
export const useTrip = create<TripState>((set) => ({
  from: { kind: 'current' },
  when: { mode: 'now' },
  sort: 'best',
  setEndpoint: (field, endpoint) => set({ [field]: endpoint, open: undefined }),
  swap: () => set((s) => ({ from: s.to, to: s.from, open: undefined })),
  clear: () =>
    set({
      travelling: undefined,
      from: { kind: 'current' },
      to: undefined,
      open: undefined,
      when: { mode: 'now' },
      sort: 'best',
    }),
  setWhen: (when) => set({ when, open: undefined }),
  setSort: (sort) => set({ sort, open: undefined }),
  setOpen: (open) => set({ open }),
  setBuyingFor: (buyingFor) => set({ buyingFor }),
  startBought: () =>
    set((s) =>
      s.buyingFor ? { travelling: s.buyingFor, buyingFor: undefined, open: undefined } : {},
    ),
  endTrip: () =>
    set({
      travelling: undefined,
      from: { kind: 'current' },
      to: undefined,
      open: undefined,
      when: { mode: 'now' },
      sort: 'best',
    }),
}));

/** The rider's position, shared by the map and place search. Never leaves the phone except as A or B. */
export const useRiderPosition = create<{ position?: LngLat }>(() => ({}));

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
