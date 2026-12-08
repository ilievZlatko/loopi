import type { Place } from '@loopi/api-client';
import { create } from 'zustand';

import { type SecureStorage, secureStorage } from '@/core/session/storage';

/** How many recent places place search keeps. */
export const RECENT_PLACES = 6;

const KEY = 'loopi.recentPlaces';

/** The list with `place` first, without an older copy of it, cut to `max`. */
export function addRecent(list: Place[], place: Place, max = RECENT_PLACES): Place[] {
  return [place, ...list.filter((p) => p.id !== place.id)].slice(0, max);
}

/** Stored places, or none when the value is missing or not what we wrote. */
export function parseRecents(value: string | null): Place[] {
  if (!value) return [];
  try {
    const list: unknown = JSON.parse(value);
    if (!Array.isArray(list)) return [];
    return list
      .filter(
        (p): p is Place =>
          typeof p === 'object' &&
          p !== null &&
          typeof p.id === 'string' &&
          typeof p.name === 'string' &&
          typeof p.lat === 'number' &&
          typeof p.lon === 'number',
      )
      .map((p) => ({ id: p.id, name: p.name, address: p.address ?? '', lat: p.lat, lon: p.lon }))
      .slice(0, RECENT_PLACES);
  } catch {
    return [];
  }
}

interface RecentState {
  places: Place[];
  loaded: boolean;
  load(): Promise<void>;
  remember(place: Place): void;
  clear(): void;
}

/**
 * The places the rider chose last (screen 7). They stay on this phone, in
 * the Keychain or Keystore, and are never sent anywhere.
 */
export function createRecentPlaces(storage: SecureStorage) {
  let loading: Promise<void> | undefined;
  return create<RecentState>((set, get) => ({
    places: [],
    loaded: false,
    load: () => {
      loading ??= (async () => {
        const stored = parseRecents(await storage.get(KEY).catch(() => null));
        // A place chosen while loading comes first.
        set((s) => ({
          loaded: true,
          places: s.places.reduceRight((list, p) => addRecent(list, p), stored),
        }));
      })();
      return loading;
    },
    remember: (place) => {
      set((s) => ({ places: addRecent(s.places, place) }));
      // Written after loading, so the stored list isn't overwritten.
      void get()
        .load()
        .then(() => storage.set(KEY, JSON.stringify(get().places)))
        .catch(() => undefined);
    },
    clear: () => {
      set({ places: [] });
      void get()
        .load()
        .then(() => {
          set({ places: [] });
          return storage.delete(KEY);
        })
        .catch(() => undefined);
    },
  }));
}

export const useRecentPlaces = createRecentPlaces(secureStorage);
