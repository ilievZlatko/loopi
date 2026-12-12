import type { Ticket } from '@loopi/api-client';

/** Tickets lasting a week or more warn a day ahead; shorter ones 5 minutes ahead (scope 6.7). */
const LONG_TICKET_MINUTES = 7 * 24 * 60;
const SHORT_LEAD_MS = 5 * 60_000;
const LONG_LEAD_MS = 24 * 60 * 60_000;

/** A notification to show before an active ticket ends. */
export interface ExpiryAlert {
  /** Changes when the ticket's end changes, so a stale alert is replaced. */
  key: string;
  ticketId: string;
  productCode: string;
  forCompanion: boolean;
  /** When to show it. */
  due: string;
  /** When the ticket ends. */
  endsAt: string;
  /** Whether it's the day-ahead warning of a week or month ticket. */
  dayAhead: boolean;
}

/**
 * The expiry warnings the rider's tickets need from now on: one for each
 * active ticket, the rider's own or a companion's. A warning whose time has
 * passed is left out: the countdown already shows it.
 */
export function expiryAlerts(tickets: readonly Ticket[], now: number): ExpiryAlert[] {
  const alerts: ExpiryAlert[] = [];
  for (const ticket of tickets) {
    if (ticket.status !== 'active' || !ticket.valid_until) continue;
    const ends = Date.parse(ticket.valid_until);
    const dayAhead = ticket.duration_minutes >= LONG_TICKET_MINUTES;
    const due = ends - (dayAhead ? LONG_LEAD_MS : SHORT_LEAD_MS);
    if (due <= now) continue;
    alerts.push({
      key: `expiry:${ticket.id}:${ticket.valid_until}`,
      ticketId: ticket.id,
      productCode: ticket.product_code,
      forCompanion: ticket.for_companion,
      due: new Date(due).toISOString(),
      endsAt: ticket.valid_until,
      dayAhead,
    });
  }
  return alerts.sort((a, b) => Date.parse(a.due) - Date.parse(b.due));
}

/** What to change in the scheduled notifications: keys to cancel, and alerts to add. */
export function planExpirySync(
  scheduled: readonly { id: string; key: string }[],
  wanted: readonly ExpiryAlert[],
): { cancel: string[]; add: ExpiryAlert[] } {
  const wantedKeys = new Set(wanted.map((a) => a.key));
  const scheduledKeys = new Set(scheduled.map((s) => s.key));
  return {
    cancel: scheduled.filter((s) => !wantedKeys.has(s.key)).map((s) => s.id),
    add: wanted.filter((a) => !scheduledKeys.has(a.key)),
  };
}
