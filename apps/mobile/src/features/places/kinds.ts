import type { Place, SavedPlace, SavedPlaceKind } from '@loopi/api-client';
import type { TFunction } from 'i18next';

/** The kinds in the order the app lists them; all but `other` once each. */
export const placeKinds: readonly SavedPlaceKind[] = ['home', 'school', 'gym', 'other'];

/** What the rider sees: the app's word for home, school and gym, else their label. */
export function placeTitle(place: Pick<SavedPlace, 'kind' | 'name'>, t: TFunction): string {
  return place.kind === 'other' ? place.name : t(`places.kinds.${place.kind}`);
}

/** Kinds a place can take: `other`, and home, school or gym unless another place has it. */
export function freeKinds(saved: readonly SavedPlace[], editing?: string): SavedPlaceKind[] {
  const taken = new Set(saved.filter((p) => p.id !== editing).map((p) => p.kind));
  return placeKinds.filter((k) => k === 'other' || !taken.has(k));
}

/** A saved place as a trip endpoint. */
export function asPlace(place: SavedPlace, t: TFunction): Place {
  return {
    id: `saved:${place.id}`,
    name: placeTitle(place, t),
    address: place.address,
    lat: place.lat,
    lon: place.lon,
  };
}

/** The list kept on the phone for offline use, or none when it isn't what we wrote. */
export function parseSavedPlaces(value: string | null): SavedPlace[] {
  if (!value) return [];
  try {
    const list: unknown = JSON.parse(value);
    if (!Array.isArray(list)) return [];
    return list.filter(
      (p): p is SavedPlace =>
        typeof p === 'object' &&
        p !== null &&
        typeof p.id === 'string' &&
        placeKinds.includes(p.kind) &&
        typeof p.name === 'string' &&
        typeof p.address === 'string' &&
        typeof p.lat === 'number' &&
        typeof p.lon === 'number',
    );
  } catch {
    return [];
  }
}
