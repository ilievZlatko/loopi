import type { Place } from '@loopi/api-client';

import { ApiException } from '@/core/api/errors';

import { roundPoint } from './queries';

/** What the card under the map says about the point under the pin. */
export type PinState =
  | { kind: 'moving' }
  | { kind: 'loading' }
  | { kind: 'place'; place: Place }
  /** Nothing named close by: the point itself can still be used. */
  | { kind: 'unnamed'; place: Place }
  | { kind: 'outside' }
  | { kind: 'offline' }
  | { kind: 'error' };

/** The pin's state from the lookup; `unnamed` is what an unnamed point is called. */
export function pinState(
  point: { lat: number; lon: number } | undefined,
  lookup: { isPending: boolean; data?: Place; error: unknown },
  unnamed: string,
): PinState {
  if (!point) return { kind: 'moving' };
  if (lookup.data) return { kind: 'place', place: lookup.data };
  if (lookup.error) {
    const code = lookup.error instanceof ApiException ? lookup.error.code : 'unknown';
    if (code === 'place_not_found') {
      const at = roundPoint(point);
      return {
        kind: 'unnamed',
        place: { id: `pin:${at.lat},${at.lon}`, name: unnamed, address: '', ...at },
      };
    }
    if (code === 'outside_service_area') return { kind: 'outside' };
    if (code === 'offline') return { kind: 'offline' };
    return { kind: 'error' };
  }
  return { kind: 'loading' };
}
