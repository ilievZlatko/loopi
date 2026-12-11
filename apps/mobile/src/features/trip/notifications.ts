import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import i18n from '@/core/i18n';

import type { TripAlert } from './alerts';
import { markShown, useLiveTrip } from './live-trip';

const CHANNEL = 'trip';

/** The text of an alert, in the rider's language. */
export function alertContent(alert: TripAlert, toLabel: string): { title: string; body: string } {
  const t = i18n.t.bind(i18n);
  const stop = alert.stop ?? t('plan.yourStop');
  switch (alert.kind) {
    case 'busDue':
      return {
        title: t('alerts.busDueTitle', { line: alert.leg?.line?.name ?? '' }),
        body: t('alerts.busDueBody', { stop }),
      };
    case 'getOffNext':
      return { title: t('alerts.getOffTitle'), body: t('alerts.getOffBody', { stop }) };
    case 'arrived':
      return { title: t('alerts.arrivedTitle'), body: toLabel };
  }
}

/**
 * Shows trip alerts while Loopi is open too, but only once: a scheduled
 * alert that the trip has already shown (by the rider's position) stays quiet.
 */
export function setUpNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const key = notification.request.content.data?.tripAlert;
      const repeat = typeof key === 'string' && useLiveTrip.getState().shown.has(key);
      if (typeof key === 'string' && !repeat) markShown([key]);
      return {
        shouldShowBanner: !repeat,
        shouldShowList: !repeat,
        shouldPlaySound: !repeat,
        shouldSetBadge: false,
      };
    },
  });
  if (Platform.OS === 'android') {
    void Notifications.setNotificationChannelAsync(CHANNEL, {
      name: i18n.t('settings.tripAlerts'),
      importance: Notifications.AndroidImportance.HIGH,
    }).catch(() => undefined);
  }
}

/** Whether Loopi may show notifications, asking once if it hasn't yet. */
export async function allowNotifications(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

function request(alert: TripAlert, toLabel: string) {
  return {
    ...alertContent(alert, toLabel),
    data: { tripAlert: alert.key },
    sound: 'default' as const,
  };
}

/** Schedules an alert for its timetable time; returns its id. */
export function scheduleAlert(alert: TripAlert, toLabel: string): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: request(alert, toLabel),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: new Date(alert.due),
      channelId: CHANNEL,
    },
  });
}

/** Shows an alert now. */
export async function showAlert(alert: TripAlert, toLabel: string): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: request(alert, toLabel),
    trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null,
  });
}

export function cancelAlert(id: string): Promise<void> {
  return Notifications.cancelScheduledNotificationAsync(id);
}
