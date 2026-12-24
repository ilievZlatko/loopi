import type { Area } from '../cities/cities';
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
  /** Places inside the area; those close to `near` first, when it's given. */
  abstract search(text: string, locale: Locale, area: Area, near?: GeoPoint): Promise<GeoPlace[]>;
  /** The nearest named place, or null when there's none close by. */
  abstract reverse(point: GeoPoint, locale: Locale): Promise<GeoPlace | null>;
}
