import request from 'supertest';

import { CityId } from '../src/cities/cities';
import {
  PlannerUnavailableError,
  OutsideServiceAreaError,
  type PlannerJourney,
} from '../src/journeys/trip-planner';
import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

const from = { lat: 43.2045, lon: 27.91 };
const to = { lat: 43.2167, lon: 27.9298 };

/** A walk, a ride on line 31, a walk: leaving at `start` (Sofia time, today in the fake clock). */
function journey(start: string, rideMin: number, transfers = 0, walk = 200): PlannerJourney {
  const t0 = new Date(`2026-12-07T${start}:00+02:00`);
  const at = (min: number) => new Date(t0.getTime() + min * 60_000);
  return {
    start: t0,
    end: at(rideMin + 6),
    transfers,
    walkDistance: walk,
    legs: [
      {
        mode: 'walk',
        start: t0,
        end: at(3),
        distance: walk,
        from: { name: null, ...from },
        to: { name: 'КОЗИРКАТА / KOZIRKATA', lat: 43.205, lon: 27.912 },
        stops: [],
        geometry: '_p~iF~ps|U_ulLnnqC',
      },
      {
        mode: 'bus',
        start: at(3),
        end: at(3 + rideMin),
        scheduled: { start: at(3), end: at(3 + rideMin) },
        distance: 2500,
        from: { stopId: 'varna:10', name: 'КОЗИРКАТА / KOZIRKATA', lat: 43.205, lon: 27.912 },
        to: { stopId: 'varna:12', name: 'ПАМЕТНИКА / ЗА КК / PAMETNIKA', lat: 43.216, lon: 27.928 },
        line: { id: 'varna:TASRUD_31', name: '31', color: '5C8B00' },
        tripId: 'varna:trip-1',
        headsign: { name: 'ВИНИЦА / VINITSA' },
        stops: [{ stopId: 'varna:11', name: 'МУЗЕЯ / ЗА ЦЕНТЪР / MUZEYA', lat: 43.21, lon: 27.92 }],
        geometry: '_p~iF~ps|U',
      },
      {
        mode: 'walk',
        start: at(3 + rideMin),
        end: at(rideMin + 6),
        distance: 100,
        from: { name: 'ПАМЕТНИКА / ЗА КК / PAMETNIKA', lat: 43.216, lon: 27.928 },
        to: { name: null, ...to },
        stops: [],
        geometry: '_p~iF~ps|U',
      },
    ],
  };
}

describeWithDatabase('journeys', () => {
  let t: TestApp;
  const plan = (body: object) =>
    request(t.app.getHttpServer()).post('/v1/journeys/plan').send(body);

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());
  beforeEach(() => {
    t.planner.error = undefined;
    t.planner.result = { journeys: [] };
    t.planner.wideResult = undefined;
    t.planner.queries.length = 0;
  });

  it('plans from now, best first, in our format', async () => {
    t.planner.result = {
      journeys: [journey('12:00', 12, 1), journey('12:02', 13, 0)],
      nextPage: 'cursor-1',
    };
    const res = await plan({ from, to, locale: 'en' }).expect(200);

    expect(t.planner.queries[0]).toMatchObject({ from, to, arriveBy: false, time: t.clock.now() });
    expect(res.body.next_page).toBe('cursor-1');
    expect(res.body.timetable_estimated).toBe(false);
    // Arrives 3 minutes later with no change: Best.
    const [best, other] = res.body.journeys;
    expect(best).toMatchObject({
      best: true,
      departure_time: '2026-12-07T10:02:00.000Z',
      arrival_time: '2026-12-07T10:21:00.000Z',
      duration_seconds: 19 * 60,
      transfers: 0,
      walk_distance_meters: 200,
      walk_seconds: 6 * 60,
    });
    expect(other.best).toBe(false);
    expect(best.legs[0]).toMatchObject({
      mode: 'walk',
      from: { stop_id: null, name: null },
      to: { name: 'Kozirkata' },
    });
    expect(best.legs[1]).toMatchObject({
      mode: 'bus',
      line: { id: 'varna:TASRUD_31', name: '31', color: '#5C8B00', text_color: '#FFFFFF' },
      trip_id: 'varna:trip-1',
      status: 'scheduled',
      scheduled_departure_time: '2026-12-07T10:05:00.000Z',
      headsign: 'Vinitsa',
      from: { stop_id: 'varna:10' },
      stops: [{ stop_id: 'varna:11', name: 'Muzeya' }],
      to: { stop_id: 'varna:12', name: 'Pametnika' },
    });
    expect(best.legs[0].line).toBeUndefined();
    expect(best.legs[0].trip_id).toBeUndefined();
    expect(best.legs[0].status).toBeUndefined();
  });

  it('names stops in Bulgarian by default and passes arrive-by and the page', async () => {
    t.planner.result = { journeys: [journey('12:00', 12)] };
    const res = await plan({
      from,
      to,
      time: '2026-12-08T07:00:00Z',
      time_mode: 'arrive',
      page: 'cursor-1',
    }).expect(200);
    expect(t.planner.queries[0]).toMatchObject({ arriveBy: true, page: 'cursor-1' });
    expect(t.planner.queries[0]!.time.toISOString()).toBe('2026-12-08T07:00:00.000Z');
    expect(res.body.journeys[0].legs[1].headsign).toBe('Виница');
    // Later departures carry no Best.
    expect(res.body.journeys[0].best).toBe(false);
  });

  it('lets the rider leave as late as they can to arrive by a time', async () => {
    t.planner.result = {
      journeys: [journey('08:00', 12), journey('08:40', 12), journey('08:20', 12)],
    };
    const res = await plan({
      from,
      to,
      time: '2026-12-07T07:00:00Z',
      time_mode: 'arrive',
    }).expect(200);
    expect(
      res.body.journeys.map((j: { departure_time: string }) => j.departure_time.slice(11, 16)),
    ).toEqual(['06:40', '06:20', '06:00']);
    expect(res.body.journeys[0].best).toBe(true);
  });

  it('looks a day ahead when nothing leaves in the next hours', async () => {
    t.planner.wideResult = { journeys: [journey('23:30', 12)] };
    const res = await plan({ from, to }).expect(200);
    expect(t.planner.queries.map((q) => !!q.wide)).toEqual([false, true]);
    expect(res.body.journeys).toHaveLength(1);
    expect(res.body.journeys[0].best).toBe(true);
  });

  it('does not look further when the way on foot is short, for a page or to arrive by a time', async () => {
    const [walk] = journey('12:00', 12).legs;
    t.planner.result = { journeys: [{ ...journey('12:00', 12, 0, 900), legs: [walk!] }] };
    await plan({ from, to }).expect(200);
    t.planner.result = { journeys: [] };
    await plan({ from, to, page: 'cursor-1' }).expect(200);
    await plan({ from, to, time_mode: 'arrive', time: '2026-12-08T07:00:00Z' }).expect(200);
    expect(t.planner.queries.some((q) => q.wide)).toBe(false);
  });

  it('never sends anyone on a walk of more than 5 km', async () => {
    const [walk] = journey('12:00', 12).legs;
    t.planner.result = { journeys: [{ ...journey('12:00', 120, 0, 10_261), legs: [walk!] }] };
    const res = await plan({ from, to }).expect(200);
    expect(t.planner.queries).toHaveLength(2);
    expect(res.body.journeys).toEqual([]);
  });

  it('plans after the timetable ends on the same weekday, with times moved back', async () => {
    t.planner.result = { journeys: [journey('12:00', 12)] };
    // Tuesday 5 January: the fake feed ends on 31 December.
    const res = await plan({ from, to, time: '2027-01-05T07:00:00Z' }).expect(200);
    expect(t.planner.queries[0]!.time.toISOString()).toBe('2026-12-29T07:00:00.000Z');
    expect(res.body.timetable_estimated).toBe(true);
    // The fake answers for 7 December; moved forward by the same 7 days.
    expect(res.body.journeys[0].departure_time).toBe('2026-12-14T10:00:00.000Z');
  });

  it('uses the timetable of the city the rider is in', async () => {
    t.planner.ranges.set(CityId.Sofia, {
      start: new Date('2026-12-17T00:00:00+02:00'),
      end: new Date('2027-06-25T00:00:00+03:00'),
    });
    const res = await plan({
      from: { lat: 42.6853, lon: 23.319 },
      to: { lat: 42.7, lon: 23.33 },
      time: '2027-01-05T07:00:00Z',
    }).expect(200);
    expect(t.planner.queries[0]!.time.toISOString()).toBe('2027-01-05T07:00:00.000Z');
    expect(res.body.timetable_estimated).toBe(false);
  });

  it('plans within one city', async () => {
    const sofia = { lat: 42.6853, lon: 23.319 };
    const two = await plan({ from: sofia, to }).expect(422);
    expect(two.body.error.code).toBe('different_cities');
    const nowhere = await plan({ from, to: { lat: 42.7, lon: 25.5 } }).expect(422);
    expect(nowhere.body.error.code).toBe('outside_service_area');
    expect(t.planner.queries).toHaveLength(0);
  });

  it('answers an empty list when there is no route', async () => {
    const res = await plan({ from, to }).expect(200);
    expect(res.body).toEqual({ journeys: [], timetable_estimated: false });
  });

  it('says when A or B is outside the area, or the planner is down', async () => {
    t.planner.error = new OutsideServiceAreaError();
    const outside = await plan({ from, to }).expect(422);
    expect(outside.body.error.code).toBe('outside_service_area');

    t.planner.error = new PlannerUnavailableError('down');
    const down = await plan({ from, to }).expect(503);
    expect(down.body.error.code).toBe('planner_unavailable');
  });

  it('rejects a malformed request', async () => {
    await plan({ from, to: { lat: 95, lon: 27.9 } }).expect(400);
    await plan({ from }).expect(400);
    await plan({ from, to, time: 'tomorrow' }).expect(400);
    await plan({ from, to, time_mode: 'whenever' }).expect(400);
  });
});
