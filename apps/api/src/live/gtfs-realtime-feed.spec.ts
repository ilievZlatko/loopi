import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { city, CityId } from '../cities/cities';
import { decodeFeed, encodeFeed, type GtfsEntity } from './gtfs-realtime';
import { GtfsRealtimeFeed } from './gtfs-realtime-feed';
import { AlertEffect } from './live-feed';

/** Parts of what Sofia's feeds said on 24 December 2026 at 20:01. */
const sample = (name: string) =>
  readFileSync(join(__dirname, '../../test/fixtures/live', `sofia-${name}.pb`));
const made = new Date('2026-12-24T18:01:59.000Z');

const feed = new GtfsRealtimeFeed(city(CityId.Sofia), {
  trips: 'https://feed.test/trips',
  vehicles: 'https://feed.test/vehicles',
  alerts: 'https://feed.test/alerts',
});

describe('GtfsRealtimeFeed', () => {
  const answer = (body: Uint8Array | string, status = 200) =>
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(body as string, { status }));
  const entities = (...entity: GtfsEntity[]) =>
    answer(
      encodeFeed({
        header: { gtfsRealtimeVersion: '2.0', timestamp: made.getTime() / 1000 },
        entity,
      }),
    );
  afterEach(() => jest.restoreAllMocks());

  it('reads the stops still ahead of each trip, with the city’s ids', async () => {
    answer(sample('trip-updates'));
    const { at, items } = await feed.trips();
    expect(at).toEqual(made);
    expect(items).toHaveLength(8);
    expect(items[0]).toMatchObject({
      id: 'sofia:TM30-TM1298-2-23-18732283300',
      lineId: 'sofia:TM30',
      cancelled: false,
    });
    expect(items[0]!.calls[0]).toEqual({
      stopId: 'sofia:TM0313',
      at: new Date(1798135409 * 1000),
    });
    for (const trip of items) {
      const times = trip.calls.map((c) => c.at!.getTime());
      expect(times).toEqual([...times].sort((a, b) => a - b));
    }
  });

  it('reads the vehicles, each on one of those trips', async () => {
    answer(sample('trip-updates'));
    const trips = new Set((await feed.trips()).items.map((t) => t.id));
    answer(sample('vehicle-positions'));
    const { items } = await feed.vehicles();
    expect(items).toHaveLength(5);
    for (const v of items) {
      expect(trips.has(v.tripId)).toBe(true);
      expect(v.id).toMatch(/^sofia:/);
      expect(made.getTime() - v.seenAt.getTime()).toBeLessThan(120_000);
    }
  });

  it('reads the notices as plain text, one for all the lines it is about', async () => {
    answer(sample('alerts'));
    const { items } = await feed.alerts();
    // Four in the feed; two of them say the same.
    expect(items).toHaveLength(3);
    const moved = items.find((a) => a.lineIds.includes('sofia:A234'))!;
    expect(moved).toMatchObject({
      effect: AlertEffect.StopMoved,
      lineIds: ['sofia:A269', 'sofia:A234'],
    });
    expect(moved.texts.get('en')).toMatch(/^From 04:30 on October 1, 2026, until/);
    expect(moved.texts.get('bg')).toMatch(/^Считано от 04:30/);
    expect(moved.links.get('en')).toBe('https://sofiatraffic.bg/en');
    for (const a of items)
      for (const text of a.texts.values()) expect(text).not.toMatch(/<\w|&nbsp;/);
  });

  it('gives a notice the same id each time, whatever the feed calls it', async () => {
    const alert = (id: string, text: string): GtfsEntity => ({
      id,
      alert: { effect: 99, descriptionText: { translation: [{ text }] } },
    });
    entities(alert('one', 'Closed'));
    const [first] = (await feed.alerts()).items;
    entities(alert('two', 'Closed'), alert('three', 'Open'), alert('four', '<p></p>'));
    const later = (await feed.alerts()).items;
    expect(later).toHaveLength(2);
    expect(later[0]!.id).toBe(first!.id);
    expect(first).toMatchObject({ effect: AlertEffect.Other, periods: [] });
    // Without a language it's the city's own.
    expect(first!.texts.get('bg')).toBe('Closed');
  });

  it('knows a cancelled trip, a skipped stop and a stop without a time', async () => {
    const trip = { tripId: 't', routeId: 'r' };
    entities(
      { id: '1', tripUpdate: { trip: { ...trip, scheduleRelationship: 3 } } },
      {
        id: '2',
        tripUpdate: {
          trip,
          stopTimeUpdate: [
            { stopId: 'skipped', scheduleRelationship: 1, departure: { time: 100 } },
            { stopId: 'unknown', scheduleRelationship: 2 },
            { stopId: 'last', arrival: { time: 200 } },
          ],
        },
      },
      { id: '3', isDeleted: true, tripUpdate: { trip } },
      { id: '4', tripUpdate: { trip: {} } },
    );
    const { items } = await feed.trips();
    expect(items).toEqual([
      expect.objectContaining({ cancelled: true, calls: [], updatedAt: made }),
      expect.objectContaining({
        cancelled: false,
        calls: [
          { stopId: 'sofia:unknown', at: null },
          { stopId: 'sofia:last', at: new Date(200_000) },
        ],
      }),
    ]);
  });

  it('leaves out vehicles without a trip, without a place, or outside the city', async () => {
    const vehicle = (latitude: number, longitude: number, tripId?: string): GtfsEntity => ({
      id: 'x',
      vehicle: {
        trip: { tripId, routeId: 'r' },
        position: { latitude, longitude },
        vehicle: { id: 'v' },
      },
    });
    entities(vehicle(0, 0, 't'), vehicle(42.7, 23.3), vehicle(NaN, 23.3, 't'), {
      id: 'y',
      vehicle: { trip: { tripId: 't', routeId: 'r' }, vehicle: { id: 'v' } },
    });
    expect((await feed.vehicles()).items).toEqual([]);
  });

  it('refuses what isn’t a feed, has no time or is far too large', async () => {
    answer('Bad gateway', 502);
    await expect(feed.trips()).rejects.toThrow('502');
    answer('<html>Maintenance</html>');
    await expect(feed.trips()).rejects.toThrow();
    answer(encodeFeed({ header: { gtfsRealtimeVersion: '2.0' } }));
    await expect(feed.trips()).rejects.toThrow('when it was made');
    answer(new Uint8Array(9 * 1024 * 1024));
    await expect(feed.trips()).rejects.toThrow('too large');
  });
});

describe('encodeFeed', () => {
  it('writes what decodeFeed reads', () => {
    const written = decodeFeed(sample('trip-updates'));
    expect(decodeFeed(encodeFeed(written))).toEqual(written);
  });
});
