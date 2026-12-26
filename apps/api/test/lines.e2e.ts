import request from 'supertest';

import { CityId } from '../src/cities/cities';
import { PlannerUnavailableError } from '../src/journeys/trip-planner';
import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

// Line 9 out to Republika and back, plus a short turn, and trolleybus 82.
const station = { id: 'varna:1', name: 'ЖП ГАРА / RAILWAY STATION', lat: 43.198, lon: 27.91 };
const opera = { id: 'varna:2', name: 'ОПЕРАТА / OPERATA', lat: 43.205, lon: 27.92 };
const republika = { id: 'varna:3', name: 'РЕПУБЛИКА / REPUBLIKA', lat: 43.28, lon: 28.04 };
const nine = {
  id: 'varna:TASRUD_5',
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
  id: 'varna:TASRUD_24',
  name: '82',
  longName: '',
  mode: 'trolleybus' as const,
  patterns: [{ code: 'tb', stops: [opera, station], trips: 10 }],
};

const day = '2026-12-07';
const t0 = (hm: string) => new Date(`${day}T${hm}:00+02:00`);
const trip = (pattern: string, start: string, stops: string[], gap = 4) => ({
  id: `varna:${pattern}-${start}`,
  pattern,
  calls: stops.map((stopId, i) => ({
    stopId,
    at: new Date(t0(start).getTime() + i * gap * 60_000),
  })),
});

const leaves = (pattern: string, hm: string, on = day) => ({
  tripId: `varna:${pattern}-${hm}`,
  pattern,
  at: new Date(`${on}T${hm}:00+02:00`),
});

describeWithDatabase('lines and stop departures', () => {
  let t: TestApp;
  const get = (path: string) => request(t.app.getHttpServer()).get(path);

  beforeAll(async () => {
    t = await createTestApp();
    t.planner.lineList = [eightyTwo, nine];
    t.planner.trips.set(`${nine.id} ${day}`, [
      trip('out', '08:00', ['varna:1', 'varna:2', 'varna:3']),
      trip('out', '08:10', ['varna:1', 'varna:2', 'varna:3']),
      trip('short', '08:15', ['varna:2', 'varna:3']),
      trip('out', '08:20', ['varna:1', 'varna:2', 'varna:3']),
      trip('back', '08:05', ['varna:3', 'varna:2', 'varna:1'], 5),
    ]);
    t.planner.departures.set(`varna:2 ${day}`, [
      leaves('out', '08:24'),
      leaves('back', '08:10'),
      leaves('tb', '08:12'),
      leaves('short', '08:15'),
    ]);
    // The trolleybus ends at the station: nobody boards there.
    t.planner.departures.set(`varna:1 ${day}`, [leaves('tb', '08:20'), leaves('out', '08:00')]);
  });
  afterAll(() => t.close());

  it('lists the lines in number order with their ends', async () => {
    const res = await get('/v1/lines?city=varna&locale=en').expect(200);
    expect(res.body.lines).toEqual([
      {
        id: 'varna:TASRUD_5',
        name: '9',
        mode: 'bus',
        color: '#326B00',
        text_color: '#FFFFFF',
        from: 'Railway Station',
        to: 'Republika',
        live: 'none',
      },
      // No long name: the ends come from the stops. No colour: the neutral one.
      {
        id: 'varna:TASRUD_24',
        name: '82',
        mode: 'trolleybus',
        color: '#6B6485',
        text_color: '#FFFFFF',
        from: 'Operata',
        to: 'Railway Station',
        live: 'none',
      },
    ]);
  });

  it('shows a line’s directions, stops and how often it runs that day', async () => {
    const res = await get(`/v1/lines/varna:TASRUD_5?date=${day}&locale=en`).expect(200);
    expect(res.body.timetable_estimated).toBe(false);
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
      ['Operata', 4],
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

  it('gives each stop its next two times today, and its first and last', async () => {
    const back = t.clock.now().getTime() - t0('08:12').getTime();
    t.clock.advance(-back);
    const res = await get(`/v1/lines/varna:TASRUD_5?date=${day}&locale=en`).expect(200);
    const [out, way] = res.body.directions;
    type Shown = { next: { time: string; status: string }[]; first_at: string; last_at: string };
    const times = (stops: Shown[]) => stops.map((s) => s.next.map((n) => n.time));
    const at = (hm: string) => t0(hm).toISOString();
    // The short turn starts at the opera.
    expect(times(out.stops)).toEqual([
      [at('08:20')],
      [at('08:14'), at('08:15')],
      [at('08:18'), at('08:19')],
    ]);
    expect(times(way.stops)).toEqual([[], [], [at('08:15')]]);
    expect(out.stops[1]).toMatchObject({ first_at: at('08:04'), last_at: at('08:24') });
    expect(out.stops[1].next[0]).toEqual({
      trip_id: 'varna:out-08:10',
      time: at('08:14'),
      scheduled_time: at('08:14'),
      status: 'scheduled',
    });
    t.clock.advance(back);

    const later = await get('/v1/lines/varna:TASRUD_5?date=2026-12-08').expect(200);
    expect(later.body.directions[0].stops[0]).toMatchObject({
      next: [],
      first_at: null,
      last_at: null,
    });
  });

  it('defaults to today, with no times on a day nothing runs', async () => {
    const today = await get('/v1/lines/varna:TASRUD_5').expect(200);
    expect(today.body.date).toBe(day);
    const quiet = await get('/v1/lines/varna:TASRUD_5?date=2026-12-08').expect(200);
    expect(quiet.body.timetable_estimated).toBe(false);
    expect(quiet.body.directions[0]).toMatchObject({ trips: 0, first_departure: null });
    expect(quiet.body.directions[0].stops[0].minutes).toBeNull();
  });

  it('shows the same weekday’s times, marked, after the timetable ends', async () => {
    // The fake feed ends on Thursday 31 December; 1 February is a Monday, like 28 December.
    t.planner.trips.set(`${nine.id} 2026-12-28`, [
      {
        id: 'varna:old',
        pattern: 'out',
        calls: ['varna:1', 'varna:2', 'varna:3'].map((stopId, i) => ({
          stopId,
          at: new Date(`2026-12-28T08:0${i * 4}:00+02:00`),
        })),
      },
    ]);
    const line = await get('/v1/lines/varna:TASRUD_5?date=2027-02-01').expect(200);
    expect(line.body).toMatchObject({ date: '2027-02-01', timetable_estimated: true });
    expect(line.body.directions[0]).toMatchObject({
      trips: 1,
      first_departure: '2027-02-01T06:00:00.000Z',
    });

    t.planner.departures.set('varna:2 2026-12-28', [leaves('out', '08:04', '2026-12-28')]);
    const stop = await get('/v1/stops/varna:2/departures?date=2027-02-01').expect(200);
    expect(stop.body).toMatchObject({ date: '2027-02-01', timetable_estimated: true });
    expect(stop.body.departures).toMatchObject([
      { line: '9', time: '2027-02-01T06:04:00.000Z', status: 'estimated', vehicle_id: null },
    ]);
    t.planner.departures.delete('varna:2 2026-12-28');
  });

  it('uses the days of the line’s own city', async () => {
    const range = {
      start: new Date('2026-12-17T00:00:00+02:00'),
      end: new Date('2027-06-25T00:00:00+03:00'),
    };
    t.planner.ranges.set(CityId.Sofia, range);
    t.planner.lineList.push({ ...nine, id: 'sofia:A9' });
    const sofia = await get('/v1/lines/sofia:A9?date=2027-02-01').expect(200);
    expect(sofia.body.timetable_estimated).toBe(false);
    const varna = await get('/v1/lines/varna:TASRUD_5?date=2027-02-01').expect(200);
    expect(varna.body.timetable_estimated).toBe(true);

    const listed = await get('/v1/lines?city=sofia').expect(200);
    expect(listed.body.lines.map((l: { id: string }) => l.id)).toEqual(['sofia:A9']);
    await get('/v1/lines').expect(400);
  });

  it('answers 404 for an unknown line and 400 for a bad date', async () => {
    expect((await get('/v1/lines/nope').expect(404)).body.error.code).toBe('line_not_found');
    await get('/v1/lines/varna:nope').expect(404);
    // Ids from before the cities had their own.
    await get('/v1/lines/1:TASRUD_5').expect(404);
    const bad = await get('/v1/lines/varna:TASRUD_5?date=2026-13-01').expect(400);
    expect(bad.body.error.code).toBe('invalid_request');
  });

  it('lists a stop’s departures in time order with the lines that call there', async () => {
    const res = await get(`/v1/stops/varna:2/departures?date=${day}&locale=en`).expect(200);
    expect(res.body.stop).toMatchObject({ id: 'varna:2', name: 'Operata' });
    expect(res.body.lines.map((l: { name: string }) => l.name)).toEqual(['9', '82']);
    expect(res.body.departures[0].trip_id).toBe('varna:back-08:10');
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
      `/v1/stops/varna:2/departures?date=${day}&line=varna:TASRUD_5&direction=0`,
    ).expect(200);
    expect(res.body.departures.map((d: { time: string }) => d.time)).toEqual([
      t0('08:15').toISOString(),
      t0('08:24').toISOString(),
    ]);
    const station = await get(`/v1/stops/varna:1/departures?date=${day}`).expect(200);
    expect(station.body.departures.map((d: { line: string }) => d.line)).toEqual(['9']);
  });

  it('answers 404 for an unknown stop and 400 for a bad direction', async () => {
    expect((await get('/v1/stops/nope/departures').expect(404)).body.error.code).toBe(
      'stop_not_found',
    );
    await get('/v1/stops/varna:2/departures?direction=2').expect(400);
  });

  it('puts the running buses where the timetable says they are now', async () => {
    // 08:12: the 08:10 out is leaving the station, the 08:05 back is past the opera.
    const back = t.clock.now().getTime() - t0('08:12').getTime();
    t.clock.advance(-back);
    const res = await get('/v1/lines/varna:TASRUD_5/vehicles?locale=en').expect(200);
    expect(res.body).toMatchObject({ live: 'none', timetable_estimated: false });
    const byWay = Object.fromEntries(
      res.body.vehicles.map((v: { direction: number }) => [v.direction, v]),
    );
    expect(res.body.vehicles).toHaveLength(2);
    expect(byWay[0]).toMatchObject({
      id: 'varna:out-08:10',
      status: 'scheduled',
      seen_at: null,
      line: '9',
      to: 'Republika',
      next_stop: { id: 'varna:2', name: 'Operata' },
      next_at: t0('08:14').toISOString(),
      next_scheduled_at: t0('08:14').toISOString(),
    });
    // Halfway from the station to the opera.
    expect(byWay[0].lat).toBeCloseTo((station.lat + opera.lat) / 2, 4);
    expect(byWay[1]).toMatchObject({ next_stop: { id: 'varna:1' } });

    const out = await get('/v1/lines/varna:TASRUD_5/vehicles?direction=0').expect(200);
    expect(out.body.vehicles.map((v: { direction: number }) => v.direction)).toEqual([0]);
    t.clock.advance(back);
  });

  it('answers 404 for an unknown line’s buses and 400 for a bad direction', async () => {
    expect((await get('/v1/lines/nope/vehicles').expect(404)).body.error.code).toBe(
      'line_not_found',
    );
    await get('/v1/lines/varna:TASRUD_5/vehicles?direction=3').expect(400);
  });

  it('says when the timetable service is down', async () => {
    t.clock.advance(61 * 60_000);
    t.planner.error = new PlannerUnavailableError('down');
    const res = await get('/v1/lines?city=varna').expect(503);
    expect(res.body.error.code).toBe('planner_unavailable');
    t.planner.error = undefined;
  });

  it('has Sofia’s metro and trams, with the ends the line really runs between', async () => {
    const vitosha = { id: 'sofia:M1', name: 'ВИТОША', english: 'Vitosha', lat: 42.68, lon: 23.31 };
    const obelya = { id: 'sofia:M2', name: 'ОБЕЛЯ', english: 'Obelya', lat: 42.74, lon: 23.27 };
    const line = (id: string, name: string, mode: 'metro' | 'tram' | 'bus' | 'other') => ({
      id: `sofia:${id}`,
      name,
      longName: 'Бизнес парк - Витоша - Бизнес парк',
      mode,
      color: 'F7941D',
      patterns: [{ code: `${id}-out`, stops: [vitosha, obelya], trips: 9 }],
    });
    t.planner.lineList = [
      line('B4', '4', 'bus'),
      line('F1', '4', 'other'),
      line('T4', '4', 'tram'),
      line('M2', 'M2', 'metro'),
    ];
    t.clock.advance(61 * 60_000);
    const res = await get('/v1/lines?city=sofia&locale=de').expect(200);
    expect(res.body.lines.map((l: { name: string; mode: string }) => [l.name, l.mode])).toEqual([
      ['4', 'tram'],
      ['4', 'bus'],
      ['4', 'other'],
      ['M2', 'metro'],
    ]);
    expect(res.body.lines[0]).toMatchObject({
      from: 'Vitosha',
      to: 'Obelya',
      text_color: '#1F1B33',
    });
    const uk = await get('/v1/lines?city=sofia&locale=uk').expect(200);
    expect(uk.body.lines[0]).toMatchObject({ from: 'Витоша', to: 'Обеля' });
  });

  it('shows tomorrow’s first when today’s are over, each time once', async () => {
    t.planner.lineList = [nine];
    const morning = trip('out', '05:30', ['varna:1', 'varna:2', 'varna:3']);
    const tomorrow = morning.calls.map((c) => ({
      ...c,
      at: new Date(c.at.getTime() + 86_400_000),
    }));
    t.planner.trips.set(`${nine.id} 2026-12-08`, [
      { ...morning, calls: tomorrow },
      // A second bus in the same minute isn't another time.
      { ...morning, id: 'varna:twin', calls: tomorrow },
    ]);
    t.clock.advance(t0('22:00').getTime() - t.clock.now().getTime());
    const res = await get('/v1/lines/varna:TASRUD_5').expect(200);
    expect(res.body.date).toBe(day);
    expect(res.body.directions[0].stops[0].next).toMatchObject([
      { time: '2026-12-08T03:30:00.000Z' },
    ]);
  });
});
