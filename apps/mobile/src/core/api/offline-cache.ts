import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import type { Query } from '@tanstack/react-query';

/**
 * The timetable answers kept on the phone, so Schedule and the map's stops
 * still show without a connection (tech-stack: offline cache). Only public
 * timetable data: nothing about the rider, whose tickets have their own
 * offline QR.
 */
export const OFFLINE_QUERIES: ReadonlySet<string> = new Set([
  'stops',
  'lines',
  'line',
  'stop-departures',
]);

/** How long a saved timetable answer is kept. A new feed busts it sooner. */
export const OFFLINE_MAX_AGE = 7 * 24 * 60 * 60_000;

/**
 * Raise when the shape of a saved answer changes, so the app drops copies
 * it can no longer read instead of showing them.
 */
export const OFFLINE_CACHE_VERSION = '1';

/** Whether a query's answer is kept on the phone: a timetable answer that loaded. */
export function keepOffline(query: Pick<Query, 'queryKey' | 'state'>): boolean {
  const kind = query.queryKey[0];
  return typeof kind === 'string' && OFFLINE_QUERIES.has(kind) && query.state.status === 'success';
}

/** Where the saved answers live: one AsyncStorage entry, written at most once a second. */
export const offlinePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'loopi.timetable-cache',
  throttleTime: 1000,
});

export const offlinePersistOptions = {
  persister: offlinePersister,
  maxAge: OFFLINE_MAX_AGE,
  buster: OFFLINE_CACHE_VERSION,
  dehydrateOptions: { shouldDehydrateQuery: keepOffline },
};
