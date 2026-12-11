/** How fast a simulated trip replays: real time, or 5 or 20 times faster. */
export type SimSpeed = 1 | 5 | 20;
export const SIM_SPEEDS: readonly SimSpeed[] = [1, 5, 20];

/**
 * A simulated trip (developer builds only): the trip's clock runs from
 * `tripStart` at `speed`, counted from the real moment `realStart`.
 */
export interface Simulation {
  speed: SimSpeed;
  realStart: number;
  tripStart: number;
}

/** The trip's time in a simulation at the real time `real`. */
export function simulatedNow(sim: Simulation, real: number): number {
  return sim.tripStart + (real - sim.realStart) * sim.speed;
}

/** Half a minute before the first leg, so the trip opens on its first step. */
export const SIM_LEAD_MS = 30_000;

/**
 * Starts a simulation at `speed`, or changes the speed of a running one
 * without jumping: the trip's clock carries on from where it is.
 */
export function simulate(
  departure: string,
  speed: SimSpeed,
  real: number,
  current?: Simulation,
): Simulation {
  const tripStart = current ? simulatedNow(current, real) : Date.parse(departure) - SIM_LEAD_MS;
  return { speed, realStart: real, tripStart };
}
