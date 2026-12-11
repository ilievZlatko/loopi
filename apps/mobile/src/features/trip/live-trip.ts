import type { Journey } from '@loopi/api-client';
import { create } from 'zustand';

import type { Simulation } from './simulation';

/** A trip that has ended at its destination, for the arrival summary (screen 12). */
export interface Arrival {
  journey: Journey;
  toLabel: string;
  /** When the rider got there, in ms: by position, the timetable or the simulation. */
  at: number;
}

/** What the running trip needs beyond the plan: the alerts shown, a simulation, the arrival. */
interface LiveTrip {
  /** Keys of the alerts already shown in this trip. */
  shown: ReadonlySet<string>;
  /** Scheduled notification ids, by alert key, so they can be cancelled. */
  scheduled: Readonly<Record<string, string>>;
  simulation?: Simulation;
  arrival?: Arrival;
  /** Rides (by leg index) the rider said they're on. */
  boarded: ReadonlySet<number>;
}

export const useLiveTrip = create<LiveTrip>(() => ({
  shown: new Set(),
  scheduled: {},
  boarded: new Set(),
}));

/** Starts the next trip with nothing shown and no simulation. */
export function resetLiveTrip(): void {
  useLiveTrip.setState({
    shown: new Set(),
    scheduled: {},
    simulation: undefined,
    arrival: undefined,
    boarded: new Set(),
  });
}

/** "I'm on board": stops asking about the ride at `index`. */
export function markBoarded(index: number): void {
  useLiveTrip.setState((s) => ({ boarded: new Set([...s.boarded, index]) }));
}

export function markShown(keys: string[]): void {
  if (keys.length === 0) return;
  useLiveTrip.setState((s) => ({ shown: new Set([...s.shown, ...keys]) }));
}

/** Closes the arrival summary. */
export function dismissArrival(): void {
  useLiveTrip.setState({ arrival: undefined });
}
