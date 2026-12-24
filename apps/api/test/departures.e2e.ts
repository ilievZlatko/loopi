import request from 'supertest';

import { PlannerUnavailableError } from '../src/journeys/trip-planner';
import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

// Four stops along one street in Varna, 0.01 degrees apart, and one in Sofia.
const stop = (id: string, name: string, lon: number) => ({ id, name, lat: 43.2, lon });
const a = stop('varna:1', 'ГАРА / GARA', 27.9);
const b = stop('varna:2', 'ОПЕРА / OPERA', 27.91);
const c = stop('varna:3', 'МУЗЕЯ / MUZEYA', 27.92);
const end = stop('varna:4', 'КРАЙ / KRAY', 27.93);

const leaves = (pattern: string, at: string) => ({
  tripId: `varna:${pattern}-${at}`,
  pattern,
  at: new Date(at),
});

describeWithDatabase('next departures', () => {
  let t: TestApp;
  const nearby = (body: object) =>
    request(t.app.getHttpServer()).post('/v1/departures/nearby').send(body);
  const next = (query = '') =>
    request(t.app.getHttpServer()).get(`/v1/stops/varna:2/departures/next?locale=en${query}`);
  const set = (iso: string) => t.clock.advance(new Date(iso).getTime() - t.clock.now().getTime());

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());
  beforeEach(() => {
    set('2026-12-07T10:00:00+02:00');
    t.planner.error = undefined;
    t.planner.nextCalls.length = 0;
    t.planner.departures.clear();
    // Both ways, so every stop but the far end has a departure; the 82 only runs out.
    t.planner.lineList = [
      {
        id: 'varna:9',
        name: '9',
        longName: '',
        mode: 'bus',
        patterns: [
          { code: 'out', stops: [a, b, c, end], trips: 30 },
          { code: 'back', stops: [c, b, a], trips: 20 },
        ],
      },
      {
        id: 'varna:82',
        name: '82',
        longName: '',
        mode: 'trolleybus',
        patterns: [{ code: 'tb', stops: [a, b], trips: 10 }],
      },
    ];
    t.planner.departures.set('varna:2 mon', [
      leaves('back', '2026-12-07T10:09:00+02:00'),
      leaves('out', '2026-12-07T10:04:00+02:00'),
      leaves('out', '2026-12-07T09:59:00+02:00'),
      leaves('tb', '2026-12-07T10:05:00+02:00'),
      leaves('out', '2026-12-07T10:24:00+02:00'),
    ]);
    t.planner.departures.set('varna:1 mon', [leaves('out', '2026-12-07T10:20:00+02:00')]);
  });

  it('lists what leaves a stop next, without the trips that end there', async () => {
    const res = await next().expect(200);
    expect(res.body).toMatchObject({
      stop: { id: 'varna:2', name: 'Opera' },
      at: '2026-12-07T08:00:00.000Z',
      timetable_estimated: false,
    });
    expect(
      res.body.departures.map((d: { to: string; time: string }) => [d.to, d.time.slice(11, 16)]),
    ).toEqual([
      ['Kray', '08:04'],
      ['Gara', '08:09'],
      ['Kray', '08:24'],
    ]);
    expect(res.body.departures[0]).toMatchObject({
      trip_id: 'varna:out-2026-12-07T10:04:00+02:00',
      line_id: 'varna:9',
      line: '9',
      mode: 'bus',
      direction: 0,
      status: 'scheduled',
      scheduled_time: '2026-12-07T08:04:00.000Z',
      vehicle_id: null,
      seen_at: null,
    });
  });

  it('narrows to a line and direction, and to a number', async () => {
    const back = await next('&line=varna:9&direction=1').expect(200);
    expect(back.body.departures.map((d: { to: string }) => d.to)).toEqual(['Gara']);
    const one = await next('&limit=1').expect(200);
    expect(one.body.departures).toHaveLength(1);
    // A few more, for those that turn out to have passed.
    expect(t.planner.nextCalls.at(-1)).toMatchObject({ perPattern: 3 });
    for (const bad of ['&limit=0', '&limit=31', '&limit=x', '&direction=2'])
      expect((await next(bad).expect(400)).body.error.code).toBe('invalid_request');
  });

  it('shows a trip once that the feed has twice', async () => {
    const twice = leaves('out', '2026-12-07T10:30:00+02:00');
    t.planner.departures.set('varna:2 mon', [twice, { ...twice, tripId: 'varna:copy' }]);
    expect((await next().expect(200)).body.departures).toHaveLength(1);
  });

  it('finds tomorrow’s first late in the evening', async () => {
    set('2026-12-07T23:50:00+02:00');
    t.planner.departures.set('varna:2 tue', [leaves('out', '2026-12-08T05:10:00+02:00')]);
    const res = await next().expect(200);
    expect(res.body.departures).toMatchObject([{ time: '2026-12-08T03:10:00.000Z' }]);
  });

  it('goes over from the timetable’s last evening to an earlier week, and says so', async () => {
    set('2026-12-31T22:00:00+02:00');
    t.planner.departures.set('varna:2 thu', [leaves('out', '2026-12-31T22:10:00+02:00')]);
    t.planner.departures.set('varna:2 fri', [leaves('out', '2026-12-25T05:10:00+02:00')]);
    const both = await next().expect(200);
    expect(both.body.timetable_estimated).toBe(true);
    expect(both.body.departures.map((d: { time: string }) => d.time)).toEqual([
      '2026-12-31T20:10:00.000Z',
      '2027-01-01T03:10:00.000Z',
    ]);
    expect(both.body.departures.map((d: { status: string }) => d.status)).toEqual([
      'scheduled',
      'estimated',
    ]);
    // Only tonight's own are shown: nothing is estimated.
    const tonight = await next('&limit=1').expect(200);
    expect(tonight.body.timetable_estimated).toBe(false);
  });

  it('lists the nearest stops first, without those where every trip ends', async () => {
    const res = await nearby({ lat: 43.2, lon: 27.9195, stops: 2, locale: 'en' }).expect(200);
    expect(res.body).toMatchObject({ city: 'varna', timetable_estimated: false });
    expect(
      res.body.stops.map((s: { stop: { id: string }; distance_meters: number }) => [
        s.stop.id,
        s.distance_meters,
      ]),
    ).toEqual([
      ['varna:3', 41],
      ['varna:2', 771],
    ]);
    expect(res.body.stops[0].departures).toEqual([]);
    expect(res.body.stops[1].departures).toHaveLength(3);

    // Right at the far end, where nobody can board.
    const atEnd = await nearby({ lat: end.lat, lon: end.lon }).expect(200);
    expect(atEnd.body.stops.map((s: { stop: { id: string } }) => s.stop.id)).toEqual([
      'varna:3',
      'varna:2',
      'varna:1',
    ]);
    // All stops in one question.
    expect(t.planner.nextCalls).toHaveLength(2);
  });

  it('refuses a point outside the cities, a bad one, and one in the address', async () => {
    const outside = await nearby({ lat: 42.7, lon: 25.5 }).expect(422);
    expect(outside.body.error.code).toBe('outside_service_area');
    for (const bad of [{}, { lat: 95, lon: 27.9 }, { lat: 43.2 }]) await nearby(bad).expect(400);
    await nearby({ lat: 43.2, lon: 27.9, stops: 11 }).expect(400);
    await request(t.app.getHttpServer()).get('/v1/departures/nearby?lat=43.2&lon=27.9').expect(404);
  });

  it('answers 404 for an unknown stop, and says when the timetable is down', async () => {
    const unknown = await request(t.app.getHttpServer())
      .get('/v1/stops/varna:nope/departures/next')
      .expect(404);
    expect(unknown.body.error.code).toBe('stop_not_found');
    t.planner.error = new PlannerUnavailableError('down');
    expect((await next().expect(503)).body.error.code).toBe('planner_unavailable');
  });
});
