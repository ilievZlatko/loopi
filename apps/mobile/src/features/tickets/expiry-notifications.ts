import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import { useSession } from '@/core/api/api';
import i18n from '@/core/i18n';
import { clockFormat, usePreferences } from '@/core/preferences-store';
import { formatClock } from '@/features/plan/journeys';
import { allowNotifications } from '@/features/trip/notifications';

import { type ExpiryAlert, expiryAlerts, planExpirySync } from './expiry-alerts';
import { useMyTickets } from './queries';
import { formatTicketDate } from './tickets';

const CHANNEL = 'tickets';

/** The text of an expiry warning, in the rider's language. */
export function expiryContent(alert: ExpiryAlert): { title: string; body: string } {
  const t = i18n.t.bind(i18n);
  const name = t(`tickets.product.${alert.productCode}.name`, { defaultValue: alert.productCode });
  const time = formatClock(alert.endsAt, i18n.language);
  const at = alert.dayAhead ? `${formatTicketDate(alert.endsAt, i18n.language)}, ${time}` : time;
  return {
    title: t(alert.dayAhead ? 'expiry.dayTitle' : 'expiry.soonTitle'),
    body: t(alert.forCompanion ? 'expiry.companionBody' : 'expiry.body', { name, time: at }),
  };
}

/** The expiry warnings already scheduled on the phone. */
async function scheduledExpiry(): Promise<{ id: string; key: string }[]> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  return all.flatMap((n) => {
    const key = n.content.data?.ticketExpiry;
    return typeof key === 'string' ? [{ id: n.identifier, key }] : [];
  });
}

/**
 * Makes the scheduled warnings match the tickets: adds the missing ones and
 * cancels those for tickets that ended, were shared or changed. With the
 * setting off, or no permission, it only cancels.
 */
export async function syncExpiryNotifications(wanted: ExpiryAlert[]): Promise<void> {
  const scheduled = await scheduledExpiry();
  // The text is in the rider's language and clock: a change to either replaces it.
  const text = `${i18n.language}|${clockFormat()}`;
  const tagged = wanted.map((alert) => ({ ...alert, key: `${alert.key}|${text}` }));
  const allowed =
    wanted.length > 0 &&
    usePreferences.getState().expiryAlerts &&
    (await allowNotifications().catch(() => false));
  const { cancel, add } = planExpirySync(scheduled, allowed ? tagged : []);
  await Promise.all(cancel.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  if (add.length === 0) return;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: i18n.t('settings.expiryAlerts'),
      importance: Notifications.AndroidImportance.HIGH,
    }).catch(() => undefined);
  }
  await Promise.all(
    add.map((alert) =>
      Notifications.scheduleNotificationAsync({
        content: { ...expiryContent(alert), data: { ticketExpiry: alert.key }, sound: 'default' },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(alert.due),
          channelId: CHANNEL,
        },
      }),
    ),
  );
}

/**
 * Keeps expiry warnings scheduled for the rider's active tickets, so they
 * arrive with Loopi closed and offline. Mounted once, in the tab layout.
 * Signing out or switching the setting off cancels them.
 */
export function useExpiryNotifications() {
  const { i18n: lang } = useTranslation();
  const signedIn = useSession().status === 'signedIn';
  const tickets = useMyTickets();
  const enabled = usePreferences((s) => s.expiryAlerts);
  const clock = usePreferences((s) => s.clock);
  const data = tickets.data;

  useEffect(() => {
    // Signed out: nothing to warn about, so whatever is scheduled is cancelled.
    const list = signedIn ? data : [];
    if (!list) return;
    const wanted = enabled ? expiryAlerts(list, Date.now()) : [];
    void syncExpiryNotifications(wanted).catch(() => undefined);
    // Language and clock change the text, so a change schedules them again.
  }, [signedIn, data, enabled, lang.language, clock]);
}
