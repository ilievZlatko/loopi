import type { Journey } from '@loopi/api-client';

/** The arrival summary's numbers (screen 12). */
export interface ArrivalStats {
  /** From the first leg's departure to arrival, in seconds. */
  tripSeconds: number;
  /** Whole minutes before the planned arrival; 0 when on time or late. */
  minutesEarly: number;
  rideMeters: number;
  walkMeters: number;
}

export function arrivalStats(journey: Journey, at: number): ArrivalStats {
  const departs = Date.parse(journey.departure_time);
  const planned = Date.parse(journey.arrival_time);
  let rideMeters = 0;
  let walkMeters = 0;
  for (const leg of journey.legs) {
    if (leg.mode === 'walk') walkMeters += leg.distance_meters;
    else rideMeters += leg.distance_meters;
  }
  return {
    tripSeconds: Math.max(0, Math.round((at - departs) / 1000)),
    minutesEarly: Math.max(0, Math.floor((planned - at) / 60_000)),
    rideMeters,
    walkMeters,
  };
}

/** "850 m" or "4.2 km", in the rider's language. */
export function formatDistance(meters: number, language: string): string {
  if (meters < 1000) {
    const rounded = Math.round(meters / 10) * 10;
    return `${new Intl.NumberFormat(language).format(rounded)} m`;
  }
  const km = new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(meters / 1000);
  return `${km} km`;
}
