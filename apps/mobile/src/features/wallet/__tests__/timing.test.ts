import { ticketTiming } from '../timing';

const start = Date.parse('2026-12-08T10:00:00Z');
const min = 60_000;

describe('ticket timing', () => {
  it('counts down the share left and the minutes', () => {
    const t = ticketTiming(start, start + 30 * min, start + 10 * min);
    expect(t.progress).toBeCloseTo(2 / 3);
    expect(t.left).toEqual({ unit: 'minutes', count: 20 });
  });

  it('rounds part minutes up and stops at nothing left', () => {
    expect(ticketTiming(start, start + 30 * min, start + 29.5 * min).left.count).toBe(1);
    const over = ticketTiming(start, start + 30 * min, start + 31 * min);
    expect(over.progress).toBe(0);
    expect(over.left.count).toBe(0);
  });

  it('speaks in days for a week ticket', () => {
    expect(ticketTiming(start, start + 7 * 24 * 60 * min, start).left).toEqual({
      unit: 'days',
      count: 7,
    });
  });
});
