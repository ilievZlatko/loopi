import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import i18n from '@/core/i18n';
import { useRiderPosition } from '@/features/plan/trip-store';

/** The background task that follows the rider during a trip. */
export const TRIP_LOCATION_TASK = 'loopi-trip-location';

/**
 * Registers the task. Runs at start-up, before any screen, so the system can
 * deliver locations to it when Loopi is in the background. The position stays
 * on the phone and is never logged.
 */
export function defineTripLocationTask(onLocation: () => void): void {
  if (TaskManager.isTaskDefined(TRIP_LOCATION_TASK)) return;
  TaskManager.defineTask<{ locations: Location.LocationObject[] }>(
    TRIP_LOCATION_TASK,
    async ({ data, error }) => {
      if (error || !data) return;
      const last = data.locations.at(-1);
      if (!last) return;
      useRiderPosition.setState({
        position: [last.coords.longitude, last.coords.latitude],
        accuracy: last.coords.accuracy ?? undefined,
        at: last.timestamp,
      });
      onLocation();
    },
  );
}

/**
 * Follows the rider with the screen locked, if they allow it. Without that,
 * the trip goes by the timetable while Loopi is in the background and its
 * scheduled alerts still come.
 */
export async function startTripLocation(): Promise<void> {
  try {
    const foreground = await Location.getForegroundPermissionsAsync();
    if (!foreground.granted) return;
    let background = await Location.getBackgroundPermissionsAsync();
    if (!background.granted && background.canAskAgain) {
      background = await Location.requestBackgroundPermissionsAsync();
    }
    if (!background.granted) return;
    if (await Location.hasStartedLocationUpdatesAsync(TRIP_LOCATION_TASK)) return;
    await Location.startLocationUpdatesAsync(TRIP_LOCATION_TASK, {
      accuracy: Location.Accuracy.High,
      distanceInterval: 15,
      timeInterval: 5000,
      activityType: Location.ActivityType.OtherNavigation,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: i18n.t('alerts.trackingTitle'),
        notificationBody: i18n.t('alerts.trackingBody'),
      },
    });
  } catch {
    // Not set up in this build, or refused: the timetable carries the trip.
  }
}

export async function stopTripLocation(): Promise<void> {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(TRIP_LOCATION_TASK)) {
      await Location.stopLocationUpdatesAsync(TRIP_LOCATION_TASK);
    }
  } catch {
    // Nothing was running.
  }
}
