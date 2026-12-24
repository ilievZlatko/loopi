import request from 'supertest';

import { CityId } from '../src/cities/cities';
import { FeedWatch } from '../src/journeys/feed-watch';
import { PlannerUnavailableError } from '../src/journeys/trip-planner';
import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

describeWithDatabase('cities', () => {
  let t: TestApp;
  const list = () => request(t.app.getHttpServer()).get('/v1/cities');

  beforeAll(async () => {
    t = await createTestApp();
    t.planner.ranges.set(CityId.Sofia, {
      start: new Date('2026-12-17T00:00:00+02:00'),
      end: new Date('2027-06-25T00:00:00+03:00'),
    });
  });
  afterAll(() => t.close());

  it('lists the four cities, each with its own timetable days', async () => {
    const res = await list().expect(200);
    expect(res.body.cities.map((c: { id: string }) => c.id)).toEqual([
      'sofia',
      'plovdiv',
      'varna',
      'burgas',
    ]);
    expect(res.body.cities[0]).toMatchObject({
      timetable: { first_day: '2026-12-17', last_day: '2027-06-24' },
      live: false,
    });
    expect(res.body.cities[2]).toEqual({
      id: 'varna',
      names: { bg: 'Варна', en: 'Varna', uk: 'Варна', de: 'Warna' },
      area: { min_lat: 43.1, min_lon: 27.75, max_lat: 43.33, max_lon: 28.08 },
      center: { lat: 43.2049, lon: 27.9105 },
      time_zone: 'Europe/Sofia',
      timetable: { first_day: '2026-08-13', last_day: '2026-12-31' },
      live: false,
      credit: { name: 'livetransport.eu', url: 'https://livetransport.eu' },
    });
  });

  it('still answers while the timetable service is down', async () => {
    t.planner.error = new PlannerUnavailableError('down');
    const res = await list().expect(200);
    expect(res.body.cities).toHaveLength(4);
    expect(res.body.cities[0].timetable).toBeNull();
    t.planner.error = undefined;
  });

  it('warns about each timetable that is about to end, not about the others', async () => {
    t.clock.advance(new Date('2026-12-24T12:00:00+02:00').getTime() - t.clock.now().getTime());
    const notices = await t.app.get(FeedWatch, { strict: false }).check();
    expect(notices.map((n) => n.split(' ')[0])).toEqual(["Plovdiv's", "Varna's", "Burgas's"]);
  });
});
