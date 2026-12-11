import type { Journey, Product, Ticket } from '@loopi/api-client';

import { intlLocale } from '@/core/locale';

/** Most riders on one group ticket (project-scope.md, section 6.2). */
export const MAX_RIDERS = 8;

/** Minutes added to a ride so a late bus doesn't outlast the ticket (section 6.4). */
export const DELAY_BUFFER_MINUTES = 5;

/** Euro cents as a price in the rider's language: €0.80 or 0,80 €. */
export function formatPrice(cents: number, language: string): string {
  return new Intl.NumberFormat(language === 'en' ? 'en-IE' : intlLocale(language), {
    style: 'currency',
    currency: 'EUR',
  }).format(cents / 100);
}

/** A date on a ticket, in Varna: "10 Dec" (with the year when it isn't this year's). */
export function formatTicketDate(iso: string, language: string, now: Date = new Date()): string {
  const year = (d: Date) =>
    d.toLocaleString('en-CA', { timeZone: 'Europe/Sofia', year: 'numeric' });
  const date = new Date(iso);
  return new Intl.DateTimeFormat(intlLocale(language), {
    timeZone: 'Europe/Sofia',
    day: 'numeric',
    month: 'short',
    ...(year(date) === year(now) ? {} : { year: 'numeric' }),
  }).format(date);
}

/**
 * How long a ticket must last for this journey, in minutes: from the first
 * boarding to the last stop, plus the delay buffer. Undefined for a walk.
 */
/**
 * Whether a ticket bought for this journey should start at once: only when
 * its first ride leaves within the delay buffer. Started earlier, it could
 * run out before the ride ends.
 */
export function startsNow(journey: Journey, now: number): boolean {
  const first = journey.legs.find((leg) => leg.mode !== 'walk');
  return (
    first !== undefined && Date.parse(first.departure_time) - now <= DELAY_BUFFER_MINUTES * 60_000
  );
}

export function rideWindowMinutes(journey: Journey): number | undefined {
  const rides = journey.legs.filter((leg) => leg.mode !== 'walk');
  const first = rides[0];
  const last = rides.at(-1);
  if (!first || !last) return undefined;
  const ms = Date.parse(last.arrival_time) - Date.parse(first.departure_time);
  return Math.ceil(ms / 60_000) + DELAY_BUFFER_MINUTES;
}

/**
 * The cheapest ticket that lasts the whole window for this many riders.
 * On equal price the longer one wins. Passes are left out for groups.
 */
export function bestProduct(
  products: Product[],
  windowMinutes: number,
  riders: number,
): Product | undefined {
  return products
    .filter((p) => p.duration_minutes >= windowMinutes && (riders === 1 || p.group))
    .sort((a, b) => a.price_cents - b.price_cents || b.duration_minutes - a.duration_minutes)[0];
}

/** A rider count kept between 1 and the most a ticket allows. */
export function clampRiders(riders: number, product?: Pick<Product, 'group'>): number {
  const most = product && !product.group ? 1 : MAX_RIDERS;
  return Math.min(Math.max(Math.round(riders), 1), most);
}

/** Tickets bought together and in the same state, shown as one card. */
export interface TicketStack {
  orderId: string;
  productCode: string;
  tickets: Ticket[];
  /** Tickets of the purchase shared with friends and not claimed yet. */
  shared: Ticket[];
}

export interface Wallet {
  /** Running groups, ending soonest first. */
  active: TicketStack[];
  /** Groups waiting to be activated, newest purchase first. */
  ready: TicketStack[];
  /** The last few used or expired tickets, newest first. */
  recent: Ticket[];
}

/** How many used or expired tickets My tickets shows. */
export const RECENT_COUNT = 5;

/** Groups tickets by purchase, keeping the order they come in. */
function stackByOrder(tickets: Ticket[]): TicketStack[] {
  const stacks = new Map<string, TicketStack>();
  for (const t of tickets) {
    let stack = stacks.get(t.order_id);
    if (!stack) {
      stack = { orderId: t.order_id, productCode: t.product_code, tickets: [], shared: [] };
      stacks.set(t.order_id, stack);
    }
    (t.status === 'shared' ? stack.shared : stack.tickets).push(t);
  }
  return [...stacks.values()];
}

/**
 * Sorts the rider's tickets for My tickets (screen 20). Tickets of one
 * purchase in the same state share a card: one group QR covers them all.
 * Tickets shared with friends stay on their purchase's ready card, as
 * waiting, until claimed (then they're gone) or back (then they're ready).
 */
export function sortWallet(tickets: Ticket[]): Wallet {
  const active = stackByOrder(
    tickets
      .filter((t) => t.status === 'active')
      .sort((a, b) => Date.parse(a.valid_until!) - Date.parse(b.valid_until!)),
  );
  const ready = stackByOrder(
    tickets
      .filter((t) => t.status === 'ready' || t.status === 'shared')
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
  );

  const ended = (t: Ticket) => Date.parse(t.valid_until ?? t.ready_until);
  const recent = tickets
    .filter((t) => t.status === 'expired')
    .sort((a, b) => ended(b) - ended(a))
    .slice(0, RECENT_COUNT);

  return { active, ready, recent };
}

/** Whole minutes left on an active ticket, never below 0. */
export function minutesLeft(validUntil: string, now: Date): number {
  return Math.max(0, Math.ceil((Date.parse(validUntil) - now.getTime()) / 60_000));
}

/** The time left as words-ready parts: days, hours or minutes. */
export function timeLeftParts(
  minutes: number,
):
  | { unit: 'days'; count: number }
  | { unit: 'hours'; count: number }
  | { unit: 'minutes'; count: number } {
  if (minutes >= 48 * 60) return { unit: 'days', count: Math.floor(minutes / (24 * 60)) };
  if (minutes >= 120) return { unit: 'hours', count: Math.floor(minutes / 60) };
  return { unit: 'minutes', count: minutes };
}

/** When the journey's last ride ends, plus the delay buffer. Undefined for a walk. */
function rideEnd(journey: Journey): number | undefined {
  const last = journey.legs.filter((leg) => leg.mode !== 'walk').at(-1);
  return last ? Date.parse(last.arrival_time) + DELAY_BUFFER_MINUTES * 60_000 : undefined;
}

/**
 * When the rider's own ride ends: the latest end of an active ticket they
 * started for themselves, or null when none runs. Until then another ticket
 * starts only for a companion (section 6.1). Tickets started for a companion
 * don't count.
 */
export function ownRideUntil(tickets: Ticket[], now: Date): string | null {
  let until: string | null = null;
  for (const t of tickets) {
    if (t.status !== 'active' || t.for_companion || !t.valid_until) continue;
    const end = Date.parse(t.valid_until);
    if (end <= now.getTime()) continue;
    if (until === null || end > Date.parse(until)) until = t.valid_until;
  }
  return until;
}

/**
 * The rider's own active tickets that last the whole journey, ending soonest
 * first: with one, the ride costs nothing (section 6.4, rule 1). A ticket
 * started for a companion covers the companion, not the rider.
 */
export function coveringTickets(tickets: Ticket[], journey: Journey, now: Date): Ticket[] {
  const end = rideEnd(journey);
  if (end === undefined) return [];
  return tickets
    .filter(
      (t) =>
        t.status === 'active' &&
        !t.for_companion &&
        t.valid_until !== null &&
        Date.parse(t.valid_until) > now.getTime() &&
        Date.parse(t.valid_until) >= end,
    )
    .sort((a, b) => Date.parse(a.valid_until!) - Date.parse(b.valid_until!));
}

/** A ticket and how many of it each rider needs. */
export interface TicketPlan {
  product: Product;
  perRider: 1 | 2;
  /** What this saves over the other choice, for all riders; absent when it saves nothing. */
  saving?: { cents: number; over: { product: Product; perRider: 1 | 2 } };
}

/** Minutes a ticket must last to cover any return later the same day. */
export const WHOLE_DAY_MINUTES = 24 * 60;

/**
 * The cheapest way to ride there and back today: one ticket each way, or
 * one that lasts the day. On equal price, fewer tickets win. Says what
 * it saves over the other way (section 6.4, rule 4).
 */
export function returnPlan(
  products: Product[],
  windowMinutes: number,
  riders: number,
): TicketPlan | undefined {
  const single = bestProduct(products, windowMinutes, riders);
  const day = bestProduct(products, WHOLE_DAY_MINUTES, riders);
  const plans: TicketPlan[] = [
    ...(day ? [{ product: day, perRider: 1 as const }] : []),
    ...(single ? [{ product: single, perRider: 2 as const }] : []),
  ];
  const cost = (p: TicketPlan) => p.product.price_cents * p.perRider;
  const [best, other] = plans.sort((a, b) => cost(a) - cost(b));
  if (!best || !other || cost(other) === cost(best)) return best;
  return {
    ...best,
    saving: {
      cents: (cost(other) - cost(best)) * riders,
      over: { product: other.product, perRider: other.perRider },
    },
  };
}
