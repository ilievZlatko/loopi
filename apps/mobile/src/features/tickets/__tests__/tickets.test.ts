import type { Journey, Product, Ticket } from '@loopi/api-client';

import {
  formatTicketDate,
  bestProduct,
  clampRiders,
  coveringTickets,
  formatPrice,
  minutesLeft,
  ownRideUntil,
  returnPlan,
  rideWindowMinutes,
  sortWallet,
  startsNow,
  timeLeftParts,
} from '../tickets';
import { ticketPath } from '../ticket-path';

const product = (code: string, minutes: number, cents: number, group = true): Product => ({
  code,
  duration_minutes: minutes,
  price_cents: cents,
  group,
  shareable: group,
});

const products = [
  product('M30', 30, 80),
  product('H1', 60, 120),
  product('HALF', 360, 200),
  product('DAY', 1440, 300),
  product('WEEK', 10080, 1000, false),
  product('MONTH', 43200, 2800, false),
];

describe('bestProduct', () => {
  it.each([
    [22, 'M30'],
    [25, 'M30'],
    [31, 'H1'],
    [75, 'HALF'],
    [400, 'DAY'],
  ])('picks the cheapest ticket covering %i minutes', (minutes, code) => {
    expect(bestProduct(products, minutes, 1)?.code).toBe(code);
  });

  it('leaves passes out for a group', () => {
    expect(bestProduct(products, 2000, 1)?.code).toBe('WEEK');
    expect(bestProduct(products, 2000, 2)).toBeUndefined();
  });

  it('prefers the longer ticket at the same price', () => {
    expect(bestProduct([product('A', 30, 100), product('B', 60, 100)], 20, 1)?.code).toBe('B');
  });
});

describe('rideWindowMinutes', () => {
  const leg = (mode: 'walk' | 'bus', from: string, to: string) =>
    ({ mode, departure_time: from, arrival_time: to }) as Journey['legs'][number];

  it('runs from the first boarding to the last stop, plus 5 minutes', () => {
    const journey = {
      legs: [
        leg('walk', '2026-12-08T07:00:00Z', '2026-12-08T07:05:00Z'),
        leg('bus', '2026-12-08T07:05:00Z', '2026-12-08T07:20:00Z'),
        leg('bus', '2026-12-08T07:25:00Z', '2026-12-08T07:31:30Z'),
        leg('walk', '2026-12-08T07:31:30Z', '2026-12-08T07:40:00Z'),
      ],
    } as Journey;
    expect(rideWindowMinutes(journey)).toBe(27 + 5);
  });

  it('is undefined for a walk', () => {
    const journey = { legs: [leg('walk', '2026-12-08T07:00:00Z', '2026-12-08T07:05:00Z')] };
    expect(rideWindowMinutes(journey as Journey)).toBeUndefined();
  });
});

describe('startsNow', () => {
  const leg = (mode: 'walk' | 'bus', from: string, to: string) =>
    ({ mode, departure_time: from, arrival_time: to }) as Journey['legs'][number];
  const journey = {
    legs: [
      leg('walk', '2026-12-08T07:00:00Z', '2026-12-08T07:05:00Z'),
      leg('bus', '2026-12-08T07:10:00Z', '2026-12-08T07:20:00Z'),
    ],
  } as Journey;

  it('starts a ticket at once only when the bus leaves within 5 minutes', () => {
    expect(startsNow(journey, Date.parse('2026-12-08T07:05:00Z'))).toBe(true);
    expect(startsNow(journey, Date.parse('2026-12-08T07:04:59Z'))).toBe(false);
  });

  it('never for a walk', () => {
    expect(startsNow({ legs: [journey.legs[0]!] } as Journey, 0)).toBe(false);
  });
});

describe('clampRiders', () => {
  it('keeps riders between 1 and 8, and passes at 1', () => {
    expect(clampRiders(0)).toBe(1);
    expect(clampRiders(12)).toBe(8);
    expect(clampRiders(3, { group: false })).toBe(1);
  });
});

describe('formatPrice', () => {
  it('writes euros the way each language does', () => {
    expect(formatPrice(80, 'en')).toBe('€0.80');
    expect(formatPrice(160, 'bg').replace(/\s/g, ' ')).toBe('1,60 €');
  });
});

describe('sortWallet', () => {
  const ticket = (over: Partial<Ticket>): Ticket => ({
    id: 't',
    order_id: 'o1',
    product_code: 'M30',
    duration_minutes: 30,
    status: 'ready',
    created_at: '2026-12-07T10:00:00Z',
    ready_until: '2027-12-07T10:00:00Z',
    activated_at: null,
    valid_until: null,
    for_companion: false,
    shared_until: null,
    ...over,
  });

  it('stacks tickets by purchase and orders each section', () => {
    const wallet = sortWallet([
      ticket({ id: 'a', order_id: 'o1' }),
      ticket({ id: 'b', order_id: 'o1' }),
      ticket({ id: 'c', order_id: 'o2', created_at: '2026-12-07T11:00:00Z' }),
      ticket({
        id: 'd',
        status: 'active',
        activated_at: '2026-12-07T10:00:00Z',
        valid_until: '2026-12-07T11:00:00Z',
      }),
      ticket({
        id: 'e',
        status: 'active',
        activated_at: '2026-12-07T10:00:00Z',
        valid_until: '2026-12-07T10:30:00Z',
      }),
      ticket({
        id: 'f',
        status: 'expired',
        activated_at: '2026-12-06T10:00:00Z',
        valid_until: '2026-12-06T10:30:00Z',
      }),
    ]);
    expect(wallet.active.map((s) => s.tickets.map((t) => t.id))).toEqual([['e', 'd']]);
    expect(wallet.ready.map((s) => [s.orderId, s.tickets.length])).toEqual([
      ['o2', 1],
      ['o1', 2],
    ]);
    expect(wallet.recent.map((t) => t.id)).toEqual(['f']);
  });

  it('keeps tickets waiting for a friend on their purchase card', () => {
    const waiting = { status: 'shared' as const, shared_until: '2026-12-08T10:00:00Z' };
    const wallet = sortWallet([
      ticket({ id: 'a', order_id: 'o1' }),
      ticket({ id: 'b', order_id: 'o1', ...waiting }),
      ticket({ id: 'c', order_id: 'o2', ...waiting }),
    ]);
    expect(
      wallet.ready.map((s) => [s.orderId, s.tickets.map((t) => t.id), s.shared.map((t) => t.id)]),
    ).toEqual([
      ['o1', ['a'], ['b']],
      ['o2', [], ['c']],
    ]);
  });
});

describe('time left', () => {
  const now = new Date('2026-12-07T10:00:00Z');
  it('rounds up to whole minutes and stops at 0', () => {
    expect(minutesLeft('2026-12-07T10:12:10Z', now)).toBe(13);
    expect(minutesLeft('2026-12-07T09:00:00Z', now)).toBe(0);
  });
  it('switches to hours, then days', () => {
    expect(timeLeftParts(119)).toEqual({ unit: 'minutes', count: 119 });
    expect(timeLeftParts(300)).toEqual({ unit: 'hours', count: 5 });
    expect(timeLeftParts(6 * 24 * 60 + 5)).toEqual({ unit: 'days', count: 6 });
  });
});

describe('returnPlan', () => {
  it.each([
    // Two rides of 25 min: 2 × 30 min (€1.60) beats a day (€3.00).
    [25, 1, 'M30', 2],
    [50, 1, 'H1', 2],
    // A 75 min ride: 2 × half day (€4.00) loses to one day (€3.00).
    [75, 1, 'DAY', 1],
    [25, 3, 'M30', 2],
  ])('for a %i min ride and %i riders picks %s × %i', (minutes, riders, code, perRider) => {
    const plan = returnPlan(products, minutes, riders);
    expect(plan?.product.code).toBe(code);
    expect(plan?.perRider).toBe(perRider);
  });

  it('says what it saves over the other way, for all riders', () => {
    expect(returnPlan(products, 25, 2)?.saving).toEqual({
      cents: 280,
      over: { product: products[3], perRider: 1 },
    });
    expect(returnPlan(products, 75, 1)?.saving).toEqual({
      cents: 100,
      over: { product: products[2], perRider: 2 },
    });
  });

  it('prefers one ticket on equal price', () => {
    const even = [product('A', 30, 150), product('D', 1440, 300)];
    expect(returnPlan(even, 20, 1)).toEqual({ product: even[1], perRider: 1 });
  });
});

describe('coveringTickets', () => {
  const now = new Date('2026-12-08T07:00:00Z');
  const journey = {
    legs: [
      {
        mode: 'walk',
        departure_time: '2026-12-08T07:00:00Z',
        arrival_time: '2026-12-08T07:05:00Z',
      },
      { mode: 'bus', departure_time: '2026-12-08T07:05:00Z', arrival_time: '2026-12-08T07:30:00Z' },
      {
        mode: 'walk',
        departure_time: '2026-12-08T07:30:00Z',
        arrival_time: '2026-12-08T07:40:00Z',
      },
    ],
  } as Journey;
  const held = (
    id: string,
    status: Ticket['status'],
    validUntil: string | null,
    forCompanion = false,
  ): Ticket => ({
    id,
    order_id: 'o',
    product_code: 'H1',
    duration_minutes: 60,
    status,
    created_at: '2026-12-08T06:00:00Z',
    ready_until: '2027-12-08T06:00:00Z',
    activated_at: validUntil ? '2026-12-08T06:50:00Z' : null,
    valid_until: validUntil,
    for_companion: forCompanion,
    shared_until: null,
  });

  it('leaves out a ticket started for a companion', () => {
    const tickets = [held('friend', 'active', '2026-12-09T06:50:00Z', true)];
    expect(coveringTickets(tickets, journey, now)).toEqual([]);
  });

  it('keeps active tickets lasting past the last stop plus 5 minutes, soonest ending first', () => {
    const tickets = [
      held('day', 'active', '2026-12-09T06:50:00Z'),
      held('hour', 'active', '2026-12-08T07:35:00Z'),
      held('short', 'active', '2026-12-08T07:34:00Z'),
      held('ready', 'ready', null),
      held('over', 'expired', '2026-12-08T06:59:00Z'),
    ];
    expect(coveringTickets(tickets, journey, now).map((t) => t.id)).toEqual(['hour', 'day']);
  });

  it('covers nothing on a walk', () => {
    const walk = { legs: [journey.legs[0]!] } as Journey;
    expect(coveringTickets([held('day', 'active', '2026-12-09T06:50:00Z')], walk, now)).toEqual([]);
  });
});

describe('formatTicketDate', () => {
  const now = new Date('2026-12-10T10:00:00Z');
  it('shows the day and month in Varna', () => {
    expect(formatTicketDate('2026-12-10T23:30:00Z', 'en', now)).toBe('11 Dec');
  });
  it('adds the year when it is another year', () => {
    expect(formatTicketDate('2027-01-09T10:00:00Z', 'en', now)).toBe('9 Jan 2027');
  });
});

describe('ticketPath', () => {
  it('cuts the notches into the top and bottom edges for a side stub', () => {
    const d = ticketPath(300, 100, { tear: 200, side: true, radius: 28, notch: 10 });
    expect(d).toContain('H 190 A 10 10 0 0 0 210 0');
    expect(d).toContain('H 210 A 10 10 0 0 0 190 100');
  });
  it('cuts the notches into the left and right edges for a bottom stub', () => {
    const d = ticketPath(300, 200, { tear: 120, side: false, radius: 28, notch: 10 });
    expect(d).toContain('V 110 A 10 10 0 0 0 300 130');
    expect(d).toContain('V 130 A 10 10 0 0 0 0 110');
  });
  it('scoops the corners like the notches when asked', () => {
    const d = ticketPath(300, 200, { tear: 120, side: false, radius: 28, notch: 10, scoop: true });
    expect(d).toMatch(/^M 10 0 H 290 A 10 10 0 0 0 300 10 /);
    expect(d).toContain('V 190 A 10 10 0 0 0 290 200');
  });
});

describe('ownRideUntil', () => {
  const now = new Date('2026-12-08T07:00:00Z');
  const active = (validUntil: string, forCompanion = false): Ticket => ({
    id: validUntil,
    order_id: 'o',
    product_code: 'H1',
    duration_minutes: 60,
    status: 'active',
    created_at: '2026-12-08T06:00:00Z',
    ready_until: '2027-12-08T06:00:00Z',
    activated_at: '2026-12-08T06:30:00Z',
    valid_until: validUntil,
    for_companion: forCompanion,
    shared_until: null,
  });

  it('is the latest end of the rider’s own running tickets', () => {
    expect(
      ownRideUntil(
        [
          active('2026-12-08T07:20:00Z'),
          active('2026-12-08T07:30:00Z'),
          active('2026-12-09T07:00:00Z', true),
        ],
        now,
      ),
    ).toBe('2026-12-08T07:30:00Z');
  });

  it('is null when only a companion’s ticket runs, or the rider’s has ended', () => {
    expect(ownRideUntil([active('2026-12-08T09:00:00Z', true)], now)).toBeNull();
    expect(ownRideUntil([active('2026-12-08T07:00:00Z')], now)).toBeNull();
    expect(ownRideUntil([], now)).toBeNull();
  });
});
