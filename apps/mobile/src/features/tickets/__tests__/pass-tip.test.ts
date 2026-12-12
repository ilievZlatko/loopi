import type { Order, Product } from '@loopi/api-client';

import { passTip } from '../pass-tip';

const NOW = Date.parse('2026-12-12T10:00:00Z');
const DAY = 24 * 60 * 60_000;

const product = (code: string, minutes: number, cents: number, group = true): Product => ({
  code,
  duration_minutes: minutes,
  price_cents: cents,
  group,
  shareable: group,
});
const PRODUCTS = [
  product('M30', 30, 80),
  product('H1', 60, 120),
  product('DAY', 1440, 300),
  product('WEEK', 7 * 1440, 1000, false),
  product('MONTH', 30 * 1440, 2800, false),
];

let n = 0;
const order = (code: string, cents: number, daysAgo: number, riders = 1): Order => ({
  id: `o${++n}`,
  number: `LP-0000-${n}`,
  product_code: code,
  riders,
  unit_price_cents: cents / riders,
  total_cents: cents,
  activate_now: true,
  payment_label: 'Test card ·· 4242',
  created_at: new Date(NOW - daysAgo * DAY).toISOString(),
  paid_at: new Date(NOW - daysAgo * DAY).toISOString(),
});

describe('passTip', () => {
  it('suggests a week pass once this week’s tickets, with this one, cost more', () => {
    const orders = [order('DAY', 300, 1), order('DAY', 300, 2), order('DAY', 300, 3)];
    expect(passTip(orders, PRODUCTS, NOW, 120)).toMatchObject({
      pass: { code: 'WEEK' },
      spentCents: 1020,
      days: 7,
    });
  });

  it('stays quiet at or under the pass price', () => {
    const orders = [order('DAY', 300, 1), order('DAY', 300, 2), order('DAY', 300, 3)];
    expect(passTip(orders, PRODUCTS, NOW, 100)).toBeUndefined();
  });

  it('prefers the month pass when the month’s tickets cost more', () => {
    const orders = Array.from({ length: 10 }, (_, i) => order('DAY', 300, 8 + i * 2));
    expect(passTip(orders, PRODUCTS, NOW, 0)).toMatchObject({ pass: { code: 'MONTH' }, days: 30 });
  });

  it('ignores tickets older than the span and group purchases', () => {
    const orders = [
      order('DAY', 300, 8),
      order('DAY', 300, 9),
      order('DAY', 300, 10),
      order('DAY', 900, 1, 3),
    ];
    expect(passTip(orders, PRODUCTS, NOW, 120)).toBeUndefined();
  });

  it('says nothing to a rider who bought that pass in its span', () => {
    const orders = [order('WEEK', 1000, 6), order('DAY', 300, 1), order('DAY', 300, 2)];
    expect(
      passTip([...orders, order('DAY', 300, 3), order('DAY', 300, 4)], PRODUCTS, NOW, 120),
    ).toBeUndefined();
  });

  it('needs pass products to compare with', () => {
    const orders = [order('DAY', 300, 1), order('DAY', 300, 2), order('DAY', 300, 3)];
    expect(passTip(orders, PRODUCTS.slice(0, 3), NOW, 300)).toBeUndefined();
  });
});
