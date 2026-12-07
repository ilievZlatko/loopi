import type { Locale } from '../users/user.dto';

export interface GeoPoint {
  lat: number;
  lon: number;
}

export interface GeoPlace {
  /** Stable for the same place, such as "N:240109189". */
  id: string;
  /** What to show first: the place's name, or its street and number. */
  name: string;
  /** The rest of the address, such as "ul. Mir 2, Varna". Empty when there's nothing to add. */
  address: string;
  lat: number;
  lon: number;
}

export class GeocoderUnavailableError extends Error {}

/** Turns text into places and places into names. Photon in development and production. */
export abstract class Geocoder {
  abstract search(text: string, locale: Locale, near?: GeoPoint): Promise<GeoPlace[]>;
  /** The nearest named place, or null when there's none close by. */
  abstract reverse(point: GeoPoint, locale: Locale): Promise<GeoPlace | null>;
}

/**
 * The area Loopi serves: the stops in the Varna feed plus about 2 km.
 * Searches stay inside it.
 */
export const SERVICE_AREA = { minLon: 27.75, minLat: 43.1, maxLon: 28.08, maxLat: 43.33 };

export function inServiceArea(p: GeoPoint): boolean {
  const a = SERVICE_AREA;
  return p.lon >= a.minLon && p.lon <= a.maxLon && p.lat >= a.minLat && p.lat <= a.maxLat;
}
