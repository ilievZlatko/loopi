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
}

export const useLiveTrip = create<LiveTrip>(() => ({ shown: new Set(), scheduled: {} }));

/** Starts the next trip with nothing shown and no simulation. */
export function resetLiveTrip(): void {
  useLiveTrip.setState({
    shown: new Set(),
    scheduled: {},
    simulation: undefined,
    arrival: undefined,
  });
}

export function markShown(keys: string[]): void {
  if (keys.length === 0) return;
  useLiveTrip.setState((s) => ({ shown: new Set([...s.shown, ...keys]) }));
}

/** Closes the arrival summary. */
export function dismissArrival(): void {
  useLiveTrip.setState({ arrival: undefined });
}
