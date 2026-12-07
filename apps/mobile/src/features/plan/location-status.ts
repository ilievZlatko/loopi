import type { LocationPermissionResponse } from 'expo-location';

/**
 * - unknown: not asked yet.
 * - granted: we may read the location.
 * - denied: the rider said no, and we can ask again.
 * - blocked: only the phone's Settings can change it.
 */
export type LocationStatus = 'unknown' | 'granted' | 'denied' | 'blocked';

export function locationStatus(
  response: Pick<LocationPermissionResponse, 'granted' | 'status' | 'canAskAgain'>,
): LocationStatus {
  if (response.granted) return 'granted';
  if (response.status === 'undetermined') return 'unknown';
  return response.canAskAgain ? 'denied' : 'blocked';
}
