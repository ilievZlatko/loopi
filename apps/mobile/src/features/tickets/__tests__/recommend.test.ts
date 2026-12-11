import type { Product } from '@loopi/api-client';

import { recommend, type TravelWindow } from '../recommend';

const product = (code: string, minutes: number, cents: number, group = true): Product => ({
  code,
  duration_minutes: minutes,
  price_cents: cents,
  group,
  shareable: group,
});

/** The placeholder fares from project-scope.md, section 6.1. */
const products = [
  product('M30', 30, 80),
  product('H1', 60, 120),
  product('HALF', 360, 200),
  product('DAY', 1440, 300),
  product('WEEK', 10080, 1000, false),
  product('MONTH', 43200, 2800, false),
];

const ride = (startHour: number, minutes: number): TravelWindow => ({
  start: startHour * 60,
  end: startHour * 60 + minutes,
});

const codes = (ps: Product[]) => ps.map((p) => p.code);

describe('recommend: the examples in project-scope.md, section 6.4', () => {
  it.each<[string, TravelWindow[], string[], number, string, number | undefined]>([
    ['one ride of 22 min', [ride(8, 22)], ['M30'], 80, 'cheapest', undefined],
    ['one ride of 75 min', [ride(8, 75)], ['HALF'], 200, 'tooShort', undefined],
    [
      'two rides of 25 min, 5 h apart',
      [ride(8, 25), ride(13, 25)],
      ['M30', 'M30'],
      160,
      'saves',
      40,
    ],
    [
      'three rides of 50 min across 10 h',
      [ride(8, 50), ride(12.5, 50), ride(17.2, 50)],
      ['DAY'],
      300,
      'saves',
      60,
    ],
  ])('%s', (_, windows, tickets, total, reason, saving) => {
    const r = recommend(products, windows, 1)!;
    expect(codes(r.tickets)).toEqual(tickets);
    expect(r.totalCents).toBe(total);
    expect(r.reason.kind).toBe(reason);
    if (r.reason.kind === 'saves') expect(r.reason.savingCents).toBe(saving);
  });

  it('names the ticket that is too short', () => {
    const r = recommend(products, [ride(8, 75)], 1)!;
    expect(r.reason).toEqual({ kind: 'tooShort', shorter: products[1] });
  });

  it('compares two short rides with the half day', () => {
    const r = recommend(products, [ride(8, 25), ride(13, 25)], 1)!;
    expect(r.reason.kind === 'saves' && codes(r.reason.over)).toEqual(['HALF']);
  });

  it('compares a day ticket with a ticket per ride', () => {
    const r = recommend(products, [ride(8, 50), ride(12.5, 50), ride(17.2, 50)], 1)!;
    expect(r.reason.kind === 'saves' && codes(r.reason.over)).toEqual(['H1', 'H1', 'H1']);
  });
});

describe('recommend: rules', () => {
  it('keeps the delay buffer: a 26-minute ride needs the 1 hour ticket', () => {
    expect(codes(recommend(products, [ride(8, 26)], 1)!.tickets)).toEqual(['H1']);
  });

  it('accepts windows out of order', () => {
    const r = recommend(products, [ride(13, 25), ride(8, 25)], 1)!;
    expect(r.totalCents).toBe(160);
  });

  it('mixes tickets when that is cheapest', () => {
    // Two rides close together, a third much later: a 1 hour ticket for the
    // first two beats a ticket each and the half day.
    const r = recommend(products, [ride(8, 10), ride(8.5, 10), ride(15, 20)], 1)!;
    expect(codes(r.tickets)).toEqual(['H1', 'M30']);
    expect(r.totalCents).toBe(200);
  });

  it('prefers fewer tickets on equal price', () => {
    const cheap = [product('A', 30, 100), product('B', 120, 200)];
    const r = recommend(cheap, [ride(8, 20), ride(9, 20)], 1)!;
    expect(codes(r.tickets)).toEqual(['B']);
  });

  it('prefers the longer ticket on equal price and count', () => {
    const same = [product('A', 30, 100), product('B', 60, 100)];
    expect(codes(recommend(same, [ride(8, 20)], 1)!.tickets)).toEqual(['B']);
  });

  it('multiplies by the riders and leaves personal passes out for a group', () => {
    // Longer than a day: only the week pass lasts, and it's personal.
    const long = [ride(0, 1500)];
    expect(codes(recommend(products, long, 1)!.tickets)).toEqual(['WEEK']);
    expect(recommend(products, long, 3)).toBeUndefined();
    const group = recommend(products, [ride(8, 22)], 3)!;
    expect(group.payingRiders).toBe(3);
    expect(group.totalCents).toBe(240);
  });

  it('gives the saving for the whole group', () => {
    const r = recommend(products, [ride(8, 25), ride(13, 25)], 2)!;
    expect(r.totalCents).toBe(320);
    expect(r.reason.kind === 'saves' && r.reason.savingCents).toBe(80);
  });
});

describe('recommend: tickets already held', () => {
  it('costs nothing when the rider is covered and rides alone', () => {
    const r = recommend(products, [ride(8, 22)], 1, 9 * 60);
    expect(r).toEqual({ tickets: [], payingRiders: 0, totalCents: 0, reason: { kind: 'covered' } });
  });

  it('charges only the others when the rider is covered', () => {
    const r = recommend(products, [ride(8, 22)], 3, 9 * 60)!;
    expect(r.payingRiders).toBe(2);
    expect(r.totalCents).toBe(160);
  });

  it('counts the delay buffer against the held ticket', () => {
    // Ends at 8:22, so the ticket must last until 8:27.
    expect(recommend(products, [ride(8, 22)], 1, 8 * 60 + 25)!.payingRiders).toBe(1);
    expect(recommend(products, [ride(8, 22)], 1, 8 * 60 + 27)!.payingRiders).toBe(0);
  });
});

describe('recommend: nothing to suggest', () => {
  it('needs a window and a rider', () => {
    expect(recommend(products, [], 1)).toBeUndefined();
    expect(recommend(products, [ride(8, 20)], 0)).toBeUndefined();
  });

  it('gives up when no ticket lasts', () => {
    expect(recommend([product('M30', 30, 80)], [ride(8, 90)], 1)).toBeUndefined();
  });
});
