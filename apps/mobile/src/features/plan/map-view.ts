/** Longitude, latitude: the order MapLibre uses. */
export type LngLat = [number, number];

/** Varna's centre, where the map opens without the rider's location. */
export const VARNA_CENTER: LngLat = [27.9147, 43.2141];

/**
 * Zoom for central Varna, and for the streets around the rider. Both are
 * close enough for the bus stops (STOPS_MIN_ZOOM); around the rider the
 * stops show full size with their names (STOP_NAMES_MIN_ZOOM).
 */
export const CITY_ZOOM = 13.5;
export const STREET_ZOOM = 16.5;

/** Where the camera starts: on the rider when we know where they are, else on Varna. */
export function initialView(position?: LngLat): { center: LngLat; zoom: number } {
  return position
    ? { center: position, zoom: STREET_ZOOM }
    : { center: VARNA_CENTER, zoom: CITY_ZOOM };
}
