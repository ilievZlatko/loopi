import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';

import { type LocationStatus, locationStatus } from './location-status';
import type { LngLat } from './map-view';
import { useRiderPosition } from './trip-store';

/**
 * The rider's location while the map is open. Asks once, the first time the
 * map opens; after a "no", the Locate button asks again or opens Settings.
 * The position stays on the phone and is never logged.
 */
export function useRiderLocation() {
  const [status, setStatus] = useState<LocationStatus>('unknown');
  const [fix, setFix] = useState<{ position: LngLat; accuracy?: number; at: number }>();

  useEffect(() => {
    let cancelled = false;
    async function check(askIfUnknown: boolean) {
      let response = await Location.getForegroundPermissionsAsync();
      if (askIfUnknown && locationStatus(response) === 'unknown') {
        response = await Location.requestForegroundPermissionsAsync();
      }
      if (!cancelled) setStatus(locationStatus(response));
    }
    void check(true).catch(() => undefined);
    // The rider may have changed it in Settings.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check(false).catch(() => undefined);
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (status !== 'granted') return;
    let subscription: Location.LocationSubscription | undefined;
    let cancelled = false;
    void Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Balanced, distanceInterval: 10 },
      ({ coords, timestamp }) =>
        setFix({
          position: [coords.longitude, coords.latitude],
          accuracy: coords.accuracy ?? undefined,
          at: timestamp,
        }),
    )
      .then((sub) => {
        if (cancelled) sub.remove();
        else subscription = sub;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [status]);

  /** Asks again, or opens Settings when only Settings can change it. */
  const askAgain = useCallback(async () => {
    if (status === 'blocked') {
      await Linking.openSettings();
      return;
    }
    setStatus(locationStatus(await Location.requestForegroundPermissionsAsync()));
  }, [status]);

  // A position from before the rider turned location off is not shown.
  const granted = status === 'granted' ? fix : undefined;
  const shown = granted?.position;
  // Place search, planning and the live trip read it from here.
  useEffect(() => {
    useRiderPosition.setState({
      position: granted?.position,
      accuracy: granted?.accuracy,
      at: granted?.at,
    });
  }, [granted]);
  return { status, position: shown, askAgain };
}
