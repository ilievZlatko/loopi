import type { Order, Product } from '@loopi/api-client';

/** Tickets lasting a week or more are passes. */
const PASS_MINUTES = 7 * 24 * 60;

export interface PassTip {
  pass: Product;
  /** Spent on single tickets in the pass's span, this purchase included. */
  spentCents: number;
  /** The pass's span, in days: 7 or 30. */
  days: number;
}

/**
 * The gentle pass tip (project-scope.md, section 6.4, rule 5): when the
 * rider's own ticket spending over a pass's span, with this purchase, comes
 * to more than the pass. Month is checked first, then week. Purchases for
 * several riders don't count, since passes are personal.
 */
export function passTip(
  orders: readonly Order[],
  products: readonly Product[],
  now: number,
  addingCents: number,
): PassTip | undefined {
  const passes = products
    .filter((p) => p.duration_minutes >= PASS_MINUTES && !p.group)
    .sort((a, b) => b.duration_minutes - a.duration_minutes);
  const passCodes = new Set(passes.map((p) => p.code));
  const own = orders.filter((o) => o.riders === 1 && !passCodes.has(o.product_code));
  for (const pass of passes) {
    const since = now - pass.duration_minutes * 60_000;
    // Already holding one bought in this span: nothing to suggest.
    if (orders.some((o) => o.product_code === pass.code && Date.parse(o.paid_at) > since)) {
      return undefined;
    }
    const spent =
      addingCents +
      own
        .filter((o) => Date.parse(o.paid_at) > since && Date.parse(o.paid_at) <= now)
        .reduce((sum, o) => sum + o.total_cents, 0);
    if (spent > pass.price_cents) {
      return { pass, spentCents: spent, days: Math.round(pass.duration_minutes / 1440) };
    }
  }
  return undefined;
}
