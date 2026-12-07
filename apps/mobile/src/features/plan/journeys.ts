import type { Journey, Leg } from '@loopi/api-client';

import type { LngLat } from './map-view';

/** The sort chips on Route options (scope, section 6.3). */
export type JourneySort = 'best' | 'fastest' | 'fewestChanges' | 'leastWalking';
export const journeySorts: JourneySort[] = ['best', 'fastest', 'fewestChanges', 'leastWalking'];

const arrival = (j: Journey) => Date.parse(j.arrival_time);

/**
 * The journeys in the chosen order. `best` keeps the API's order (Best
 * first, then by arrival); the others break ties by arrival.
 */
export function sortJourneys(journeys: readonly Journey[], sort: JourneySort): Journey[] {
  const list = [...journeys];
  if (sort === 'best') return list;
  const key: Record<Exclude<JourneySort, 'best'>, (j: Journey) => number> = {
    fastest: (j) => j.duration_seconds,
    fewestChanges: (j) => j.transfers,
    leastWalking: (j) => j.walk_distance_meters,
  };
  const by = key[sort];
  return list.sort((a, b) => by(a) - by(b) || arrival(a) - arrival(b));
}

/** Rides only: the legs that get a line badge. */
export const rides = (j: Journey): Leg[] => j.legs.filter((leg) => leg.mode !== 'walk');

/** Whole minutes, rounded up so a 30-second walk still shows as 1 min. */
export const minutes = (seconds: number) => Math.max(1, Math.ceil(seconds / 60));

/** "1 h 5 min" or "25 min". Strings come from the caller so both languages work. */
export function formatDuration(
  seconds: number,
  words: { hours: (h: number) => string; minutes: (m: number) => string },
): string {
  const total = minutes(seconds);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return words.minutes(m);
  return m === 0 ? words.hours(h) : `${words.hours(h)} ${words.minutes(m)}`;
}

/** Clock time in Varna, whatever the phone's time zone: "09:05". */
export function formatClock(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'bg' ? 'bg-BG' : 'en-GB', {
    timeZone: 'Europe/Sofia',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso));
}

/** Minutes until the journey leaves; 0 when it's time to go. */
export function leavesInMinutes(j: Journey, now: Date): number {
  return Math.max(0, Math.floor((Date.parse(j.departure_time) - now.getTime()) / 60_000));
}

/**
 * Decodes an encoded polyline (precision 5), as OpenTripPlanner sends a leg's
 * path, into longitude and latitude pairs.
 */
export function decodePolyline(encoded: string): LngLat[] {
  const points: LngLat[] = [];
  let index = 0;
  let lat = 0;
  let lon = 0;
  const next = () => {
    let result = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20 && index < encoded.length);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };
  while (index < encoded.length) {
    lat += next();
    lon += next();
    points.push([lon / 1e5, lat / 1e5]);
  }
  return points;
}

/** West, south, east, north around every point of the journey, or undefined when it has none. */
export function journeyBounds(j: Journey): [number, number, number, number] | undefined {
  const points = j.legs.flatMap((leg) => decodePolyline(leg.geometry));
  if (points.length === 0) return undefined;
  const lons = points.map((p) => p[0]);
  const lats = points.map((p) => p[1]);
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
}

/** The map lines for all journeys: the selected one in its lines' colours, the rest faint. */
export function journeyLines(journeys: readonly Journey[], selected: number, walkColor: string) {
  return {
    type: 'FeatureCollection' as const,
    features: journeys.flatMap((j, ji) =>
      j.legs.map((leg, li) => ({
        type: 'Feature' as const,
        id: `${ji}-${li}`,
        properties: {
          selected: ji === selected,
          walk: leg.mode === 'walk',
          color: leg.line?.color ?? walkColor,
        },
        geometry: { type: 'LineString' as const, coordinates: decodePolyline(leg.geometry) },
      })),
    ),
  };
}
