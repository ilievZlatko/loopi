/** The stop closest to a sheet offset. */
export function nearestStop(offset: number, stops: number[]): number {
  'worklet';
  let best = stops[0]!;
  for (const stop of stops) {
    if (Math.abs(stop - offset) < Math.abs(best - offset)) best = stop;
  }
  return best;
}
