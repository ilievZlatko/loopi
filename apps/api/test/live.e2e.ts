import request from 'supertest';

import { decodeFeed, type GtfsFeed } from '../src/live/gtfs-realtime';
import { AlertEffect } from '../src/live/live-feed';
import { LiveService } from '../src/live/live.service';
import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

// Bus 72 north through three stops in Sofia, and a metro line without live data.
const stop = (id: string, name: string, lat: number) => ({
  id: `sofia:${id}`,
  name,
  lat,
  lon: 23.32,
});
const a = stop('A1', 'ПЪРВА', 42.69);
const b = stop('A2', 'ВТОРА', 42.7);
const c = stop('A3', 'ТРЕТА', 42.71);
const t0 = new Date('2026-12-07T10:00:00Z');
const at = (minutes: number) => new Date(t0.getTime() + minutes * 60_000);
const token = 'a-token-for-tests-that-is-long-enough';

describeWithDatabase('live data', () => {
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());
  const refresh = () => t.app.get(LiveService, { strict: false }).refresh();
  const next = async () =>
    (await http().get('/v1/stops/sofia:A2/departures/next?locale=en').expect(200)).body.departures;
  const nearby = (more: object = {}) =>
    http()
      .post('/v1/vehicles/nearby')
      .send({ lat: 42.7, lon: 23.32, ...more });
  /** Seconds into the service day, for a Sofia time. */
  const s = (hm: string) => Number(hm.slice(0, 2)) * 3600 + Number(hm.slice(3)) * 60;

  beforeAll(async () => {
    t = await createTestApp({}, { feedToken: token });
    t.planner.lineList = [
      {
        id: 'sofia:A72',
        name: '72',
        longName: '',
        mode: 'bus',
        patterns: [{ code: 'out', stops: [a, b, c], trips: 30 }],
      },
      {
        id: 'sofia:M1',
        name: 'M1',
        longName: '',
        mode: 'metro',
        patterns: [{ code: 'metro', stops: [a, c], trips: 30 }],
      },
    ];
    const calls = (first: string, gap = 4) =>
      [a, b, c].map((x, i) => ({ stopId: x.id, seconds: s(first) + i * gap * 60 }));
    // By the timetable at the second stop at 11:58 (late), 12:06 (early) and 12:20 (not left yet).
    t.planner.times.set('sofia:late', { pattern: 'out', calls: calls('11:54') });
    t.planner.times.set('sofia:early', { pattern: 'out', calls: calls('12:02') });
    t.planner.times.set('sofia:waiting', { pattern: 'out', calls: calls('12:16') });
    t.planner.times.set('sofia:night', { pattern: 'out', calls: calls('24:10') });
  });
  afterAll(() => t.close());
  beforeEach(async () => {
    t.clock.advance(t0.getTime() - t.clock.now().getTime());
    t.planner.departures.set('sofia:A2 mon', [
      { tripId: 'sofia:late', pattern: 'out', at: at(-2 + 1) },
      { tripId: 'sofia:early', pattern: 'out', at: at(6) },
      { tripId: 'sofia:waiting', pattern: 'out', at: at(20) },
      { tripId: 'sofia:M', pattern: 'metro', at: at(8) },
    ]);
    const live = (id: string, ...ahead: [string, number][]) => ({
      id: `sofia:${id}`,
      lineId: 'sofia:A72',
      updatedAt: t0,
      cancelled: false,
      calls: ahead.map(([stopId, n]) => ({ stopId: `sofia:${stopId}`, at: at(n) })),
    });
    t.live.error = undefined;
    t.live.at = t0;
    t.live.tripList = [
      live('late', ['A2', 3], ['A3', 7]),
      live('early', ['A3', 5]),
      live('waiting', ['A1', 21], ['A2', 25], ['A3', 29]),
    ];
    t.live.vehicleList = [
      { id: 'sofia:7059', tripId: 'sofia:late', lat: 42.695 },
      { id: 'sofia:7060', tripId: 'sofia:early', lat: 42.705 },
      { id: 'sofia:7061', tripId: 'sofia:unheard-of', lat: 42.7 },
    ].map((v) => ({ ...v, lineId: 'sofia:A72', lon: 23.32, seenAt: t0 }));
    t.live.alertList = [];
    await refresh();
  });

  it('shows the real time of a late bus and drops one that has passed early', async () => {
    const list = await next();
    expect(list.map((d: { trip_id: string }) => d.trip_id)).toEqual([
      'sofia:late',
      'sofia:M',
      'sofia:waiting',
    ]);
    expect(list[0]).toMatchObject({
      time: at(3).toISOString(),
      scheduled_time: at(-1).toISOString(),
      status: 'live',
      vehicle_id: 'sofia:7059',
      seen_at: t0.toISOString(),
    });
    expect(list[1]).toMatchObject({ status: 'scheduled', vehicle_id: null });
    expect(list[2]).toMatchObject({
      status: 'estimated',
      time: at(25).toISOString(),
      scheduled_time: at(20).toISOString(),
      vehicle_id: null,
    });
  });

  it('turns every time back to the timetable 90 seconds after the feed stops', async () => {
    t.live.error = new Error('down');
    t.clock.advance(91_000);
    await refresh();
    const list = await next();
    expect(list.map((d: { trip_id: string; status: string }) => [d.trip_id, d.status])).toEqual([
      ['sofia:early', 'scheduled'],
      ['sofia:M', 'scheduled'],
      ['sofia:waiting', 'scheduled'],
    ]);
    expect((await nearby().expect(200)).body).toMatchObject({ live: false, vehicles: [] });
    await http().get('/v1/vehicles/sofia:7059').expect(404);
    const cities = await http().get('/v1/cities').expect(200);
    expect(cities.body.cities[0]).toMatchObject({ id: 'sofia', live: false });
  });

  it('tells which cities and lines are live', async () => {
    const cities = await http().get('/v1/cities').expect(200);
    expect(cities.body.cities.map((x: { live: boolean }) => x.live)).toEqual([
      true,
      false,
      false,
      false,
    ]);
    const lines = await http().get('/v1/lines?city=sofia').expect(200);
    expect(lines.body.lines.map((l: { id: string; live: string }) => [l.id, l.live])).toEqual([
      ['sofia:A72', 'full'],
      ['sofia:M1', 'none'],
    ]);
  });

  it('gives the stops of a line the real times', async () => {
    const trip = (id: string, first: number) => ({
      id: `sofia:${id}`,
      pattern: 'out',
      calls: [a, b, c].map((x, i) => ({ stopId: x.id, at: at(first + i * 4) })),
    });
    t.planner.trips.set('sofia:A72 2026-12-07', [
      trip('late', -6),
      trip('early', 2),
      trip('waiting', 16),
    ]);
    const res = await http().get('/v1/lines/sofia:A72').expect(200);
    const [first, second] = res.body.directions[0].stops;
    expect(second.next).toEqual([
      {
        trip_id: 'sofia:late',
        time: at(3).toISOString(),
        scheduled_time: at(-2).toISOString(),
        status: 'live',
      },
      {
        trip_id: 'sofia:waiting',
        time: at(25).toISOString(),
        scheduled_time: at(20).toISOString(),
        status: 'estimated',
      },
    ]);
    // The other two have left the first stop.
    expect(first.next.map((n: { trip_id: string }) => n.trip_id)).toEqual(['sofia:waiting']);
  });

  it('shows a line’s real vehicles, and never a made-up one', async () => {
    const res = await http().get('/v1/lines/sofia:A72/vehicles?locale=en').expect(200);
    expect(res.body).toMatchObject({ live: 'full', timetable_estimated: false });
    // The third is on a trip the timetable doesn't have.
    expect(res.body.vehicles).toHaveLength(2);
    expect(res.body.vehicles[0]).toEqual({
      id: 'sofia:7059',
      status: 'live',
      seen_at: t0.toISOString(),
      trip_id: 'sofia:late',
      line_id: 'sofia:A72',
      line: '72',
      mode: 'bus',
      color: '#6B6485',
      text_color: '#FFFFFF',
      direction: 0,
      to: 'Treta',
      lat: 42.695,
      lon: 23.32,
      heading: 0,
      next_stop: { id: 'sofia:A2', name: 'Vtora', lat: 42.7, lon: 23.32 },
      next_at: at(3).toISOString(),
      next_scheduled_at: at(-2).toISOString(),
    });
    const metro = await http().get('/v1/lines/sofia:M1/vehicles').expect(200);
    expect(metro.body).toMatchObject({ live: 'none', vehicles: [] });
  });

  it('finds the vehicles around a point, the nearest first, with the point in the body', async () => {
    const near = await nearby({ lat: 42.704 }).expect(200);
    expect(near.body).toMatchObject({ city: 'sofia', live: true });
    expect(near.body.vehicles.map((v: { id: string }) => v.id)).toEqual([
      'sofia:7060',
      'sofia:7059',
    ]);
    const close = await nearby({ lat: 42.704, radius_meters: 300 }).expect(200);
    expect(close.body.vehicles).toHaveLength(1);
    await nearby({ radius_meters: 5001 }).expect(400);
    await nearby({ lat: 95 }).expect(400);
    const outside = await nearby({ lat: 42.7, lon: 25.5 }).expect(422);
    expect(outside.body.error.code).toBe('outside_service_area');
    // No live data in Varna: an empty list, and it says why.
    const varna = await nearby({ lat: 43.2, lon: 27.91 }).expect(200);
    expect(varna.body).toMatchObject({ city: 'varna', live: false, vehicles: [] });
  });

  it('follows one vehicle to its last stop', async () => {
    const res = await http().get('/v1/vehicles/sofia:7059?locale=en').expect(200);
    expect(res.body.vehicle).toMatchObject({ id: 'sofia:7059', line: '72' });
    expect(res.body.stops).toEqual([
      {
        id: 'sofia:A2',
        name: 'Vtora',
        lat: 42.7,
        lon: 23.32,
        time: at(3).toISOString(),
        scheduled_time: at(-2).toISOString(),
        status: 'live',
      },
      expect.objectContaining({ id: 'sofia:A3', time: at(7).toISOString() }),
    ]);
    for (const id of ['sofia:nope', 'nope', 'sofia:7061']) {
      const none = await http().get(`/v1/vehicles/${id}`).expect(404);
      expect(none.body.error.code).toBe('vehicle_not_found');
    }
  });

  it('plans with the delays, and leaves out a ride that can’t be caught any more', async () => {
    const plan = async () =>
      (
        await http()
          .post('/v1/journeys/plan')
          .send({ from: { lat: 42.7, lon: 23.32 }, to: { lat: 42.71, lon: 23.32 } })
          .expect(200)
      ).body.journeys;
    const ride = (tripId: string, planned: number, expected: number) => ({
      start: at(expected),
      end: at(expected + 4),
      transfers: 0,
      walkDistance: 0,
      legs: [
        {
          mode: 'bus' as const,
          start: at(expected),
          end: at(expected + 4),
          scheduled: { start: at(planned), end: at(planned + 4) },
          distance: 1100,
          from: { stopId: b.id, name: b.name, lat: b.lat, lon: b.lon },
          to: { stopId: c.id, name: c.name, lat: c.lat, lon: c.lon },
          line: { id: 'sofia:A72', name: '72' },
          tripId,
          stops: [],
          geometry: '',
        },
      ],
    });
    t.planner.result = { journeys: [ride('sofia:late', -2, 3), ride('sofia:early', 6, 6)] };
    const found = await plan();
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ departure_time: at(3).toISOString() });
    expect(found[0].legs[0]).toMatchObject({
      status: 'live',
      departure_time: at(3).toISOString(),
      scheduled_departure_time: at(-2).toISOString(),
      arrival_time: at(7).toISOString(),
      scheduled_arrival_time: at(2).toISOString(),
      vehicle_id: 'sofia:7059',
      seen_at: t0.toISOString(),
    });

    // The planner still has a delay we have no news of: the timetable's time is all we know.
    t.planner.result = { journeys: [ride('sofia:M', 8, 11)] };
    expect((await plan())[0]).toMatchObject({
      departure_time: at(8).toISOString(),
      legs: [{ status: 'scheduled', departure_time: at(8).toISOString() }],
    });
    // It has a delay for a trip we know of, but not this one yet.
    t.live.tripList[2]!.calls[1]!.at = at(20);
    await refresh();
    t.planner.result = { journeys: [ride('sofia:waiting', 20, 21)] };
    expect((await plan())[0].legs[0]).toMatchObject({
      status: 'estimated',
      departure_time: at(21).toISOString(),
    });
  });

  it('lists the city’s notices in the rider’s language, those that apply now first', async () => {
    const alert = (id: string, start: number, texts: [string, string][]) => ({
      id: `sofia:${id}`,
      effect: AlertEffect.Detour,
      lineIds: ['sofia:A72', 'sofia:gone'],
      stopIds: ['sofia:A2'],
      periods: [{ start: at(start), end: at(start + 60) }],
      texts: new Map(texts),
      links: new Map([['en', 'https://sofiatraffic.bg/en']]),
    });
    t.live.alertList = [
      alert('later', 600, [['bg', 'По-късно']]),
      alert('now', -5, [
        ['bg', 'Обход'],
        ['en', 'Detour'],
      ]),
    ];
    await refresh();
    const res = await http().get('/v1/alerts?city=sofia&locale=uk').expect(200);
    expect(res.body).toMatchObject({ city: 'sofia', available: true });
    expect(
      res.body.alerts.map((x: { text: string; language: string }) => [x.text, x.language]),
    ).toEqual([
      ['Detour', 'en'],
      ['По-късно', 'bg'],
    ]);
    expect(res.body.alerts[0]).toMatchObject({
      id: 'sofia:now',
      effect: 'detour',
      lines: [{ id: 'sofia:A72', name: '72' }],
      stops: [{ id: 'sofia:A2' }],
      starts_at: at(-5).toISOString(),
      ends_at: at(55).toISOString(),
      url: 'https://sofiatraffic.bg/en',
    });
    const varna = await http().get('/v1/alerts?city=varna').expect(200);
    expect(varna.body).toEqual({ city: 'varna', available: false, alerts: [] });
    await http().get('/v1/alerts').expect(400);
  });

  describe('the delays for OpenTripPlanner', () => {
    const read = async (): Promise<GtfsFeed> => {
      const res = await http()
        .get('/v1/internal/sofia/trip-updates')
        .set('Authorization', `Bearer ${token}`)
        .buffer(true)
        .parse((r, done) => {
          const chunks: Buffer[] = [];
          r.on('data', (chunk: Buffer) => chunks.push(chunk));
          r.on('end', () => done(null, Buffer.concat(chunks)));
        })
        .expect(200);
      return decodeFeed(res.body as Buffer);
    };

    it('are its own ids with their service day, and empty once they are old', async () => {
      const feed = await read();
      expect(feed.entity).toHaveLength(3);
      expect(feed.entity![0]!.tripUpdate).toMatchObject({
        trip: { tripId: 'late', routeId: 'A72', startDate: '20261207' },
        stopTimeUpdate: [
          { stopId: 'A2', departure: { time: at(3).getTime() / 1000 } },
          { stopId: 'A3' },
        ],
      });
      t.clock.advance(91_000);
      expect((await read()).entity ?? []).toEqual([]);
    });

    it('keep a night bus on the day before', async () => {
      const night = new Date('2026-12-07T00:15:00+02:00');
      t.clock.advance(night.getTime() - t.clock.now().getTime());
      t.live.at = night;
      t.live.tripList = [
        {
          id: 'sofia:night',
          lineId: 'sofia:A72',
          updatedAt: night,
          cancelled: false,
          calls: [{ stopId: 'sofia:A2', at: new Date('2026-12-07T00:18:00+02:00') }],
        },
      ];
      await refresh();
      expect((await read()).entity![0]!.tripUpdate!.trip.startDate).toBe('20261206');
    });

    it('are only for OpenTripPlanner, and not in the contract', async () => {
      await http().get('/v1/internal/sofia/trip-updates').expect(404);
      await http()
        .get('/v1/internal/sofia/trip-updates')
        .set('Authorization', `Bearer ${token}x`)
        .expect(404);
      await http().get('/v1/internal/atlantis/trip-updates').expect(404);
    });

    it('need no token on the same machine, unless they come through a proxy', async () => {
      const open = await createTestApp();
      const get = () => request(open.app.getHttpServer()).get('/v1/internal/sofia/trip-updates');
      await get().expect(200);
      await get().set('X-Forwarded-For', '203.0.113.9').expect(404);
      await open.close();
    });
  });
});
