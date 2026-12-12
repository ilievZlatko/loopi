import type { Ticket } from '@loopi/api-client';

import { expiryAlerts, planExpirySync } from '../expiry-alerts';

const NOW = Date.parse('2026-12-12T10:00:00Z');

const ticket = (over: Partial<Ticket>): Ticket => ({
  id: 't1',
  order_id: 'o1',
  product_code: 'H1',
  duration_minutes: 60,
  status: 'active',
  created_at: '2026-12-12T09:00:00Z',
  ready_until: '2027-12-12T09:00:00Z',
  activated_at: '2026-12-12T09:40:00Z',
  valid_until: '2026-12-12T10:40:00Z',
  for_companion: false,
  shared_until: null,
  ...over,
});

describe('expiryAlerts', () => {
  it('warns 5 minutes before a short ticket ends', () => {
    expect(expiryAlerts([ticket({})], NOW)).toEqual([
      {
        key: 'expiry:t1:2026-12-12T10:40:00Z',
        ticketId: 't1',
        productCode: 'H1',
        forCompanion: false,
        due: '2026-12-12T10:35:00.000Z',
        endsAt: '2026-12-12T10:40:00Z',
        dayAhead: false,
      },
    ]);
  });

  it('warns a day ahead for week and month tickets, but 5 minutes ahead for a day ticket', () => {
    const alerts = expiryAlerts(
      [
        ticket({
          id: 'w',
          product_code: 'WEEK',
          duration_minutes: 7 * 24 * 60,
          valid_until: '2026-12-18T10:00:00Z',
        }),
        ticket({
          id: 'd',
          product_code: 'DAY',
          duration_minutes: 24 * 60,
          valid_until: '2026-12-13T09:00:00Z',
        }),
      ],
      NOW,
    );
    expect(alerts.map((a) => [a.ticketId, a.due, a.dayAhead])).toEqual([
      ['d', '2026-12-13T08:55:00.000Z', false],
      ['w', '2026-12-17T10:00:00.000Z', true],
    ]);
  });

  it('includes companion tickets, marked as such', () => {
    expect(expiryAlerts([ticket({ for_companion: true })], NOW)[0]?.forCompanion).toBe(true);
  });

  it('skips tickets that are not running, and warnings whose time has passed', () => {
    expect(
      expiryAlerts(
        [
          ticket({ id: 'ready', status: 'ready', activated_at: null, valid_until: null }),
          ticket({ id: 'shared', status: 'shared' }),
          ticket({ id: 'expired', status: 'expired', valid_until: '2026-12-12T09:00:00Z' }),
          // Ends in 3 minutes: inside the 5-minute window already.
          ticket({ id: 'late', valid_until: '2026-12-12T10:03:00Z' }),
        ],
        NOW,
      ),
    ).toEqual([]);
  });
});

describe('planExpirySync', () => {
  it('cancels warnings no longer wanted and adds the missing ones', () => {
    const [a, b] = expiryAlerts(
      [ticket({ id: 'a' }), ticket({ id: 'b', valid_until: '2026-12-12T11:00:00Z' })],
      NOW,
    );
    const plan = planExpirySync(
      [
        { id: 'n1', key: a!.key },
        { id: 'n2', key: 'expiry:gone:2026-12-12T10:20:00Z' },
      ],
      [a!, b!],
    );
    expect(plan).toEqual({ cancel: ['n2'], add: [b] });
  });

  it('cancels everything when nothing is wanted', () => {
    expect(planExpirySync([{ id: 'n1', key: 'k' }], [])).toEqual({ cancel: ['n1'], add: [] });
  });
});
