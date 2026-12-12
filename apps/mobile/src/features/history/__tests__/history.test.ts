import type { Order } from '@loopi/api-client';

import { formatPaidAt, groupByMonth } from '../history';

const order = (id: string, paidAt: string, totalCents: number): Order => ({
  id,
  number: `LP-0000-000${id}`,
  product_code: 'M30',
  riders: 1,
  unit_price_cents: totalCents,
  total_cents: totalCents,
  activate_now: false,
  payment_label: 'Test card ·· 4242',
  created_at: paidAt,
  paid_at: paidAt,
});

describe('groupByMonth', () => {
  it('groups by the month in Varna, newest first, with each month’s total', () => {
    const groups = groupByMonth(
      [
        order('1', '2026-11-18T10:00:00Z', 200),
        order('2', '2026-12-02T10:00:00Z', 1000),
        // 30 Nov 23:30 UTC is already 1 December in Varna.
        order('3', '2026-11-30T23:30:00Z', 160),
        order('4', '2026-11-03T10:00:00Z', 2800),
      ],
      'en',
    );
    expect(groups.map((g) => [g.title, g.totalCents, g.orders.map((o) => o.id)])).toEqual([
      ['December 2026', 1160, ['2', '3']],
      ['November 2026', 3000, ['1', '4']],
    ]);
  });

  it('names months in the rider’s language, capitalised', () => {
    expect(groupByMonth([order('1', '2026-12-02T10:00:00Z', 80)], 'bg')[0]?.title).toMatch(
      /^Декември 2026/,
    );
  });

  it('is empty without purchases', () => {
    expect(groupByMonth([], 'en')).toEqual([]);
  });
});

describe('formatPaidAt', () => {
  const now = new Date('2026-12-12T10:00:00Z');
  it('says Today with the time for today’s purchases', () => {
    expect(formatPaidAt('2026-12-12T07:05:00Z', 'en', 'Today', now, '24h')).toBe('Today, 09:05');
  });
  it('gives the day for earlier ones, and the year for last year’s', () => {
    expect(formatPaidAt('2026-12-02T10:00:00Z', 'en', 'Today', now, '24h')).toBe('2 Dec');
    expect(formatPaidAt('2025-12-02T10:00:00Z', 'en', 'Today', now, '24h')).toBe('2 Dec 2025');
  });
});
