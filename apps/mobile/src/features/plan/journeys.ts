import type { Journey, Leg } from '@loopi/api-client';

import { intlLocale } from '@/core/locale';
import { type ClockFormat, clockFormat } from '@/core/preferences-store';
import type { LngLat } from './map-view';
import { lineColor } from './line-colors';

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

/** Seconds standing at the stop before leg `i`: from the end of the leg before it to its departure. */
export function waitBefore(j: Journey, i: number): number {
  const leg = j.legs[i];
  const before = j.legs[i - 1];
  if (!leg || !before || leg.mode === 'walk') return 0;
  return Math.max(0, (Date.parse(leg.departure_time) - Date.parse(before.arrival_time)) / 1000);
}

/**
 * Seconds spent waiting at stops: at each change, plus, given `from` (ms),
 * from then until the journey leaves, for a rider who is already at the stop.
 */
export function waitSeconds(j: Journey, from?: number): number {
  let wait = from === undefined ? 0 : Math.max(0, (Date.parse(j.departure_time) - from) / 1000);
  for (let i = 1; i < j.legs.length; i++) wait += waitBefore(j, i);
  return wait;
}

/**
 * The ways on after a missed bus, from `now` (ms): the least waiting and
 * walking first. Minutes until arrival count once and minutes standing or
 * walking twice, so a slightly later bus that saves a long wait or walk
 * comes first, then earliest arrival.
 */
export function easiestOrder(journeys: readonly Journey[], now: number): Journey[] {
  const cost = (j: Journey) => (arrival(j) - now) / 1000 + waitSeconds(j, now) + j.walk_seconds;
  return [...journeys].sort((a, b) => cost(a) - cost(b) || arrival(a) - arrival(b));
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

/** A line number as its badge shows it: "209 Б" as "209Б", so the badge stays compact. */
export function badgeName(name: string): string {
  return name.replace(/(\d)\s+(?=\p{L})/gu, '$1');
}

/** Clock time in Varna, whatever the phone's time zone: "09:05". */
export function formatClock(
  iso: string,
  locale: string,
  clock: ClockFormat = clockFormat(),
): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: 'Europe/Sofia',
    hour: clock === '12h' ? 'numeric' : '2-digit',
    minute: '2-digit',
    hourCycle: clock === '12h' ? 'h12' : 'h23',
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
          color: leg.line ? lineColor(leg.line.color).color : walkColor,
        },
        geometry: { type: 'LineString' as const, coordinates: decodePolyline(leg.geometry) },
      })),
    ),
  };
}

type RouteLinesData = ReturnType<typeof journeyLines>;

/** Distance between two points, in degrees scaled for latitude: only compared, never shown. */
function segmentLength(a: LngLat, b: LngLat): number {
  const dx = (b[0] - a[0]) * Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180);
  const dy = b[1] - a[1];
  return Math.hypot(dx, dy);
}

/**
 * The route lines with the selected journey drawn only to `progress` (0 to
 * 1) of its length, leg after leg, so it can draw along the map (motion
 * table: "Route appears"). The other journeys stay whole.
 */
export function drawUpTo(data: RouteLinesData, progress: number): RouteLinesData {
  if (progress >= 1) return data;
  const selected = data.features.filter((f) => f.properties.selected);
  const total = selected.reduce(
    (sum, f) =>
      sum +
      f.geometry.coordinates.reduce(
        (s, p, i, all) => (i === 0 ? s : s + segmentLength(all[i - 1]!, p)),
        0,
      ),
    0,
  );
  let left = Math.max(0, progress) * total;
  const features = data.features.flatMap((f) => {
    if (!f.properties.selected) return [f];
    const coords = f.geometry.coordinates;
    const kept: LngLat[] = coords.length > 0 ? [coords[0]!] : [];
    for (let i = 1; i < coords.length && left > 0; i++) {
      const a = coords[i - 1]!;
      const b = coords[i]!;
      const length = segmentLength(a, b);
      if (length <= left) {
        kept.push(b);
        left -= length;
      } else {
        const t = left / length;
        kept.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        left = 0;
      }
    }
    if (kept.length < 2) return [];
    return [{ ...f, geometry: { ...f.geometry, coordinates: kept } }];
  });
  return { ...data, features };
}
