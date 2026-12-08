import type { components } from '@loopi/api-client';
import type { FeatureCollection, Point } from 'geojson';

export type Stop = components['schemas']['StopDto'];

/** Stops show from this zoom: a whole-city view would be a carpet of dots. */
export const STOPS_MIN_ZOOM = 13.5;
/** Names show from this zoom, once there is room for them. */
export const STOP_NAMES_MIN_ZOOM = 16;

/** The stops as map points, each carrying its name. */
export function stopsGeoJson(
  stops: Stop[],
): FeatureCollection<Point, { id: string; name: string }> {
  return {
    type: 'FeatureCollection',
    features: stops.map((s) => ({
      type: 'Feature',
      id: s.id,
      geometry: { type: 'Point', coordinates: [s.lon, s.lat] },
      properties: { id: s.id, name: s.name },
    })),
  };
}
