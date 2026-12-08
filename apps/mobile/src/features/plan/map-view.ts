/** Longitude, latitude: the order MapLibre uses. */
export type LngLat = [number, number];

/** Varna's centre, where the map opens without the rider's location. */
export const VARNA_CENTER: LngLat = [27.9147, 43.2141];

/** Zoom for the whole city, and for the streets around the rider. */
export const CITY_ZOOM = 12.5;
export const STREET_ZOOM = 15.5;

/** Where the camera starts: on the rider when we know where they are, else on Varna. */
export function initialView(position?: LngLat): { center: LngLat; zoom: number } {
  return position
    ? { center: position, zoom: STREET_ZOOM }
    : { center: VARNA_CENTER, zoom: CITY_ZOOM };
}
