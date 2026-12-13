import request from 'supertest';

import { PlannerUnavailableError } from '../src/journeys/trip-planner';
import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

// Line 9 out to Republika and back, plus a short turn, and trolleybus 82.
const station = { id: '1:1', name: 'ЖП ГАРА / RAILWAY STATION', lat: 43.198, lon: 27.91 };
const opera = { id: '1:2', name: 'ОПЕРАТА / OPERA', lat: 43.205, lon: 27.92 };
const republika = { id: '1:3', name: 'РЕПУБЛИКА / REPUBLIKA', lat: 43.28, lon: 28.04 };
const nine = {
  id: '1:TASRUD_5',
  name: '9',
  longName: 'ЖП Гара - Република / Railway Station - Republika',
  mode: 'bus' as const,
  color: '326B00',
  patterns: [
    { code: 'out', stops: [station, opera, republika], trips: 30, geometry: 'abc_shape' },
    { code: 'back', stops: [republika, opera, station], trips: 28 },
    { code: 'short', stops: [opera, republika], trips: 2 },
  ],
};
const eightyTwo = {
  id: '1:TASRUD_24',
  name: '82',
  longName: '',
  mode: 'trolleybus' as const,
  patterns: [{ code: 'tb', stops: [opera, station], trips: 10 }],
};

const day = '2026-12-07';
const t0 = (hm: string) => new Date(`${day}T${hm}:00+02:00`);
const trip = (pattern: string, start: string, stops: string[], gap = 4) => ({
  pattern,
  calls: stops.map((stopId, i) => ({
    stopId,
    at: new Date(t0(start).getTime() + i * gap * 60_000),
  })),
});

describeWithDatabase('lines and stop departures', () => {
  let t: TestApp;
  const get = (path: string) => request(t.app.getHttpServer()).get(path);

  beforeAll(async () => {
    t = await createTestApp();
    t.planner.lineList = [eightyTwo, nine];
    t.planner.trips.set(`${nine.id} ${day}`, [
      trip('out', '08:00', ['1:1', '1:2', '1:3']),
      trip('out', '08:10', ['1:1', '1:2', '1:3']),
      trip('short', '08:15', ['1:2', '1:3']),
      trip('out', '08:20', ['1:1', '1:2', '1:3']),
      trip('back', '08:05', ['1:3', '1:2', '1:1'], 5),
    ]);
    t.planner.departures.set(`1:2 ${day}`, [
      { pattern: 'out', at: t0('08:24') },
      { pattern: 'back', at: t0('08:10') },
      { pattern: 'tb', at: t0('08:12') },
      { pattern: 'short', at: t0('08:15') },
    ]);
    // The trolleybus ends at the station: nobody boards there.
    t.planner.departures.set(`1:1 ${day}`, [
      { pattern: 'tb', at: t0('08:20') },
      { pattern: 'out', at: t0('08:00') },
    ]);
  });
  afterAll(() => t.close());

  it('lists the lines in number order with their ends', async () => {
    const res = await get('/v1/lines?locale=en').expect(200);
    expect(res.body.lines).toEqual([
      {
        id: '1:TASRUD_5',
        name: '9',
        mode: 'bus',
        color: '#326B00',
        from: 'Railway Station',
        to: 'Republika',
      },
      // No long name: the ends come from the stops. No colour: grey.
      {
        id: '1:TASRUD_24',
        name: '82',
        mode: 'trolleybus',
        color: '#8E8E93',
        from: 'Opera',
        to: 'Railway Station',
      },
    ]);
  });

  it('shows a line’s directions, stops and how often it runs that day', async () => {
    const res = await get(`/v1/lines/1:TASRUD_5?date=${day}&locale=en`).expect(200);
    expect(res.body.in_timetable).toBe(true);
    const [out, back] = res.body.directions;
    expect(out).toMatchObject({
      id: 0,
      to: 'Republika',
      shape: 'abc_shape',
      trips: 4,
      every_minutes: 10,
      first_departure: t0('08:00').toISOString(),
      last_departure: t0('08:20').toISOString(),
    });
    expect(out.stops.map((s: { name: string; minutes: number }) => [s.name, s.minutes])).toEqual([
      ['Railway Station', 0],
      ['Opera', 4],
      ['Republika', 8],
    ]);
    expect(back).toMatchObject({
      id: 1,
      to: 'Railway Station',
      shape: null,
      trips: 1,
      every_minutes: null,
    });
    expect(back.stops[2].minutes).toBe(10);
  });

  it('defaults to today and has no times outside the timetable', async () => {
    const today = await get('/v1/lines/1:TASRUD_5').expect(200);
    expect(today.body.date).toBe(day);
    const later = await get('/v1/lines/1:TASRUD_5?date=2027-02-01').expect(200);
    expect(later.body.in_timetable).toBe(false);
    expect(later.body.directions[0]).toMatchObject({ trips: 0, first_departure: null });
    expect(later.body.directions[0].stops[0].minutes).toBeNull();
  });

  it('answers 404 for an unknown line and 400 for a bad date', async () => {
    expect((await get('/v1/lines/nope').expect(404)).body.error.code).toBe('line_not_found');
    const bad = await get('/v1/lines/1:TASRUD_5?date=2026-13-01').expect(400);
    expect(bad.body.error.code).toBe('invalid_request');
  });

  it('lists a stop’s departures in time order with the lines that call there', async () => {
    const res = await get(`/v1/stops/1:2/departures?date=${day}&locale=en`).expect(200);
    expect(res.body.stop).toMatchObject({ id: '1:2', name: 'Opera' });
    expect(res.body.lines.map((l: { name: string }) => l.name)).toEqual(['9', '82']);
    expect(
      res.body.departures.map((d: { line: string; direction: number; to: string }) => [
        d.line,
        d.direction,
        d.to,
      ]),
    ).toEqual([
      ['9', 1, 'Railway Station'],
      ['82', 0, 'Railway Station'],
      ['9', 0, 'Republika'],
      ['9', 0, 'Republika'],
    ]);
  });

  it('narrows to one line and direction, and skips trips that end at the stop', async () => {
    const res = await get(
      `/v1/stops/1:2/departures?date=${day}&line=1:TASRUD_5&direction=0`,
    ).expect(200);
    expect(res.body.departures.map((d: { time: string }) => d.time)).toEqual([
      t0('08:15').toISOString(),
      t0('08:24').toISOString(),
    ]);
    const station = await get(`/v1/stops/1:1/departures?date=${day}`).expect(200);
    expect(station.body.departures.map((d: { line: string }) => d.line)).toEqual(['9']);
  });

  it('answers 404 for an unknown stop and 400 for a bad direction', async () => {
    expect((await get('/v1/stops/nope/departures').expect(404)).body.error.code).toBe(
      'stop_not_found',
    );
    await get('/v1/stops/1:2/departures?direction=2').expect(400);
  });

  it('puts the running buses where the timetable says they are now', async () => {
    // 08:12: the 08:10 out is leaving the station, the 08:05 back is past the opera.
    const back = t.clock.now().getTime() - t0('08:12').getTime();
    t.clock.advance(-back);
    const res = await get('/v1/lines/1:TASRUD_5/vehicles?locale=en').expect(200);
    expect(res.body.in_timetable).toBe(true);
    const byWay = Object.fromEntries(
      res.body.vehicles.map((v: { direction: number }) => [v.direction, v]),
    );
    expect(res.body.vehicles).toHaveLength(2);
    expect(byWay[0]).toMatchObject({
      id: `out ${t0('08:10').toISOString()}`,
      next_stop: { id: '1:2', name: 'Opera' },
      next_at: t0('08:14').toISOString(),
    });
    // Halfway from the station to the opera.
    expect(byWay[0].lat).toBeCloseTo((station.lat + opera.lat) / 2, 4);
    expect(byWay[1]).toMatchObject({ next_stop: { id: '1:1' } });

    const out = await get('/v1/lines/1:TASRUD_5/vehicles?direction=0').expect(200);
    expect(out.body.vehicles.map((v: { direction: number }) => v.direction)).toEqual([0]);
    t.clock.advance(back);
  });

  it('answers 404 for an unknown line’s buses and 400 for a bad direction', async () => {
    expect((await get('/v1/lines/nope/vehicles').expect(404)).body.error.code).toBe(
      'line_not_found',
    );
    await get('/v1/lines/1:TASRUD_5/vehicles?direction=3').expect(400);
  });

  it('says when the timetable service is down', async () => {
    t.clock.advance(61 * 60_000);
    t.planner.error = new PlannerUnavailableError('down');
    const res = await get('/v1/lines').expect(503);
    expect(res.body.error.code).toBe('planner_unavailable');
    t.planner.error = undefined;
  });
});
