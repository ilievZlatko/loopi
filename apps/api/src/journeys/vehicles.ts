import type { PlannerStop, PlannerTrip } from './trip-planner';

type LngLat = [lon: number, lat: number];

/** Decodes an encoded polyline (precision 5) into longitude and latitude pairs. */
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

/** Metres between two points, near enough for a city. */
function metres(a: LngLat, b: LngLat): number {
  const k = Math.cos(((a[1] + b[1]) / 2) * (Math.PI / 180));
  return Math.hypot((a[1] - b[1]) * 111_320, (a[0] - b[0]) * 111_320 * k);
}

/** Degrees clockwise from north, from `a` towards `b`. */
function heading(a: LngLat, b: LngLat): number {
  const k = Math.cos(((a[1] + b[1]) / 2) * (Math.PI / 180));
  const deg = (Math.atan2((b[0] - a[0]) * k, b[1] - a[1]) * 180) / Math.PI;
  return Math.round((deg + 360) % 360);
}

/**
 * A pattern's path with each of its stops placed along it, so a bus between
 * two stops can be put on the street rather than on a straight line. Without
 * a usable shape the path is the stops themselves.
 */
export interface PlacedPath {
  points: LngLat[];
  /** Metres from the start to each point. */
  along: number[];
  /** Metres from the start to each stop, in the pattern's order. */
  stops: number[];
}

export function placeStops(stops: PlannerStop[], geometry?: string): PlacedPath {
  const stopPoints = stops.map((s): LngLat => [s.lon, s.lat]);
  const shape = geometry ? decodePolyline(geometry) : [];
  const points = shape.length >= 2 ? shape : stopPoints;
  const along = [0];
  for (let i = 1; i < points.length; i++)
    along.push(along[i - 1]! + metres(points[i - 1]!, points[i]!));
  // Each stop at the nearest point on the path at or after the previous stop's,
  // so a route that passes the same street twice keeps its order.
  let from = 0;
  const placed = stopPoints.map((p) => {
    let best = from;
    let bestDistance = Infinity;
    for (let i = from; i < points.length; i++) {
      const d = metres(p, points[i]!);
      if (d < bestDistance) {
        bestDistance = d;
        best = i;
      }
    }
    from = best;
    return along[best]!;
  });
  return { points, along, stops: placed };
}

/** The point `distance` metres along the path, and which way the path runs there. */
function pointAt(path: PlacedPath, distance: number): { at: LngLat; heading: number | null } {
  const { points, along } = path;
  if (points.length === 1) return { at: points[0]!, heading: null };
  let i = 1;
  while (i < points.length - 1 && along[i]! < distance) i++;
  const a = points[i - 1]!;
  const b = points[i]!;
  const span = along[i]! - along[i - 1]!;
  const t = span > 0 ? Math.min(1, Math.max(0, (distance - along[i - 1]!) / span)) : 0;
  return {
    at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
    heading: span > 0 ? heading(a, b) : null,
  };
}

/** Further from its route than this, a vehicle is on another street. */
const OFF_ROUTE_M = 150;

/**
 * Which way the path runs where a vehicle is, for feeds that don't say. Looks
 * only between the stops around it, because a route can pass the same street
 * both ways. Null when it's off its route.
 */
export function headingAt(
  path: PlacedPath,
  at: { lat: number; lon: number },
  nextStop: number,
): number | null {
  const { points, along, stops } = path;
  const from = stops[Math.max(0, nextStop - 1)] ?? 0;
  const to = stops[Math.max(1, nextStop)] ?? Infinity;
  let best = OFF_ROUTE_M;
  let found: number | null = null;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    if (along[i]! <= from || along[i - 1]! >= to || along[i] === along[i - 1]) continue;
    const d = metresToSegment([at.lon, at.lat], a, b);
    if (d < best) {
      best = d;
      found = heading(a, b);
    }
  }
  return found;
}

function metresToSegment(p: LngLat, a: LngLat, b: LngLat): number {
  const k = Math.cos((a[1] * Math.PI) / 180);
  const [px, py] = [(p[0] - a[0]) * k, p[1] - a[1]];
  const [bx, by] = [(b[0] - a[0]) * k, b[1] - a[1]];
  const length = bx * bx + by * by;
  const t = length > 0 ? Math.min(1, Math.max(0, (px * bx + py * by) / length)) : 0;
  return Math.hypot(px - bx * t, py - by * t) * 111_320;
}

export interface VehiclePosition {
  lon: number;
  lat: number;
  /** Degrees clockwise from north; null when it can't be told. */
  heading: number | null;
  /** The index in the pattern's stops of the next stop the bus reaches. */
  nextStop: number;
}

/**
 * Where a trip's bus should be at `now` by the timetable: between the two
 * stops it is due to leave and reach, as far along the street as the time
 * between them has passed. Undefined before the trip leaves its first stop
 * or after it reaches its last, and when its calls don't match the pattern.
 */
export function vehicleAt(
  trip: PlannerTrip,
  pattern: { stops: PlannerStop[] },
  path: PlacedPath,
  now: Date,
): VehiclePosition | undefined {
  const { calls } = trip;
  if (calls.length < 2 || calls.length !== pattern.stops.length) return undefined;
  const time = now.getTime();
  if (time < calls[0]!.at.getTime() || time >= calls[calls.length - 1]!.at.getTime())
    return undefined;
  let i = 1;
  while (calls[i]!.at.getTime() <= time) i++;
  const leave = calls[i - 1]!.at.getTime();
  const reach = calls[i]!.at.getTime();
  const t = reach > leave ? (time - leave) / (reach - leave) : 0;
  const distance = path.stops[i - 1]! + (path.stops[i]! - path.stops[i - 1]!) * t;
  const { at, heading } = pointAt(path, distance);
  return { lon: at[0], lat: at[1], heading, nextStop: i };
}
