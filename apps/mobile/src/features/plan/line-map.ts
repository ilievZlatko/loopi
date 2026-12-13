import type { LineDirection } from '@/features/schedule/timetable';

import { decodePolyline } from './journeys';
import type { LngLat } from './map-view';

/**
 * The path a line direction drives: its shape from the timetable, or straight
 * lines between its stops when the timetable has none.
 */
export function linePath(direction: Pick<LineDirection, 'shape' | 'stops'>): LngLat[] {
  const shape = direction.shape ? decodePolyline(direction.shape) : [];
  return shape.length >= 2 ? shape : direction.stops.map((s): LngLat => [s.lon, s.lat]);
}

/** The direction on the map: its path, and its stops as points with their names. */
export function lineGeoJson(direction: Pick<LineDirection, 'shape' | 'stops'>) {
  return {
    type: 'FeatureCollection' as const,
    features: [
      {
        type: 'Feature' as const,
        id: 'path',
        properties: { kind: 'path' },
        geometry: { type: 'LineString' as const, coordinates: linePath(direction) },
      },
      ...direction.stops.map((s) => ({
        type: 'Feature' as const,
        id: s.id,
        properties: { kind: 'stop', id: s.id, name: s.name },
        geometry: { type: 'Point' as const, coordinates: [s.lon, s.lat] as LngLat },
      })),
    ],
  };
}

/** West, south, east, north around the path and stops, or undefined when there are none. */
export function lineBounds(
  direction: Pick<LineDirection, 'shape' | 'stops'>,
): [number, number, number, number] | undefined {
  const points = [...linePath(direction), ...direction.stops.map((s): LngLat => [s.lon, s.lat])];
  if (points.length === 0) return undefined;
  const lons = points.map((p) => p[0]);
  const lats = points.map((p) => p[1]);
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
}

/** The line's buses as points, with which way they head (degrees from north, or -1). */
export function vehiclesGeoJson(
  vehicles: { id: string; lat: number; lon: number; heading: number | null }[],
) {
  return {
    type: 'FeatureCollection' as const,
    features: vehicles.map((v) => ({
      type: 'Feature' as const,
      id: v.id,
      properties: { id: v.id, heading: v.heading ?? -1 },
      geometry: { type: 'Point' as const, coordinates: [v.lon, v.lat] as LngLat },
    })),
  };
}
