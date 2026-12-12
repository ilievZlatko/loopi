import type { Order } from '@loopi/api-client';

import { intlLocale } from '@/core/locale';
import type { ClockFormat } from '@/core/preferences-store';
import { formatClock } from '@/features/plan/journeys';
import { formatTicketDate } from '@/features/tickets/tickets';

/** One month of purchases in History (screen 24), newest month first. */
export interface MonthGroup {
  /** YYYY-MM in Varna. */
  key: string;
  /** "December 2026", in the rider's language. */
  title: string;
  totalCents: number;
  orders: Order[];
}

const monthKey = (iso: string) =>
  new Date(iso)
    .toLocaleDateString('en-CA', { timeZone: 'Europe/Sofia', year: 'numeric', month: '2-digit' })
    .slice(0, 7);

/** Groups paid orders by the month they were paid in Varna, newest first, with each month's total. */
export function groupByMonth(orders: Order[], language: string): MonthGroup[] {
  const sorted = [...orders].sort((a, b) => Date.parse(b.paid_at) - Date.parse(a.paid_at));
  const groups: MonthGroup[] = [];
  for (const order of sorted) {
    const key = monthKey(order.paid_at);
    let group = groups.at(-1);
    if (group?.key !== key) {
      const title = new Intl.DateTimeFormat(intlLocale(language), {
        timeZone: 'Europe/Sofia',
        month: 'long',
        year: 'numeric',
      }).format(new Date(order.paid_at));
      group = {
        key,
        title: title.charAt(0).toUpperCase() + title.slice(1),
        totalCents: 0,
        orders: [],
      };
      groups.push(group);
    }
    group.orders.push(order);
    group.totalCents += order.total_cents;
  }
  return groups;
}

/** When an order was paid, in Varna: "Today, 09:05", or "2 Dec" (with the year when it isn't this year's). */
export function formatPaidAt(
  iso: string,
  language: string,
  todayLabel: string,
  now: Date = new Date(),
  clock?: ClockFormat,
): string {
  const day = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Europe/Sofia' });
  return day(new Date(iso)) === day(now)
    ? `${todayLabel}, ${formatClock(iso, language, clock)}`
    : formatTicketDate(iso, language, now);
}
