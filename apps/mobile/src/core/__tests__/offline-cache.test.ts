import { keepOffline, OFFLINE_MAX_AGE } from '../api/offline-cache';

const query = (key: unknown[], status: 'success' | 'error' | 'pending' = 'success') =>
  ({ queryKey: key, state: { status } }) as unknown as Parameters<typeof keepOffline>[0];

describe('keepOffline', () => {
  it('keeps timetable answers that loaded', () => {
    expect(keepOffline(query(['stops', 'en']))).toBe(true);
    expect(keepOffline(query(['lines', 'bg']))).toBe(true);
    expect(keepOffline(query(['line', '7', '2026-12-13', 'en']))).toBe(true);
    expect(keepOffline(query(['stop-departures', 's1', '2026-12-13']))).toBe(true);
  });

  it('never keeps anything about the rider', () => {
    for (const key of [
      'tickets',
      'orders',
      'payment-methods',
      'favourites',
      'transfers',
      'journeys',
    ]) {
      expect(keepOffline(query([key]))).toBe(false);
    }
  });

  it("doesn't keep failed or unfinished answers", () => {
    expect(keepOffline(query(['lines', 'en'], 'error'))).toBe(false);
    expect(keepOffline(query(['lines', 'en'], 'pending'))).toBe(false);
  });

  it('keeps them for a week', () => {
    expect(OFFLINE_MAX_AGE).toBe(7 * 24 * 60 * 60_000);
  });
});
