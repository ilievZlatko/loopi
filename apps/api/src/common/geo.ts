export interface Point {
  lat: number;
  lon: number;
}

/** Metres between two points in a straight line, near enough for a city. */
export function distance(a: Point, b: Point): number {
  const k = Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  const dLat = (a.lat - b.lat) * 111_320;
  const dLon = (a.lon - b.lon) * 111_320 * k;
  return Math.hypot(dLat, dLon);
}
