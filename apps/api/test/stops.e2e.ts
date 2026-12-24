import request from 'supertest';

import { PlannerUnavailableError } from '../src/journeys/trip-planner';
import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

describeWithDatabase('stops', () => {
  let t: TestApp;
  const list = (query = '') => request(t.app.getHttpServer()).get(`/v1/stops?city=varna${query}`);

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('lists the stops in the rider’s language, with no sign-in, and keeps them an hour', async () => {
    t.planner.stopList = [
      { id: 'varna:1000', name: 'ДЕВНЯ /ЗА КВАРТАЛИ/ DEVNYA', lat: 43.24562, lon: 27.85674 },
      { id: 'sofia:A0328', name: 'БУЛ. К. ВЕЛИЧКОВ', lat: 42.70669, lon: 23.29992 },
    ];
    const bg = await list().expect(200);
    expect(bg.body).toEqual({
      stops: [{ id: 'varna:1000', name: 'Девня', lat: 43.24562, lon: 27.85674 }],
    });
    const en = await list('&locale=en').expect(200);
    expect(en.body.stops[0].name).toBe('Devnya');
    expect(t.planner.stopCalls).toBe(1);

    t.clock.advance(61 * 60_000);
    await list().expect(200);
    expect(t.planner.stopCalls).toBe(2);
  });

  it('keeps each city’s stops apart', async () => {
    const calls = t.planner.stopCalls;
    const res = await request(t.app.getHttpServer()).get('/v1/stops?city=sofia').expect(200);
    expect(res.body.stops.map((s: { id: string }) => s.id)).toEqual(['sofia:A0328']);
    expect(t.planner.stopCalls).toBe(calls + 1);
  });

  it('needs a city it knows', async () => {
    for (const path of ['/v1/stops', '/v1/stops?city=ruse']) {
      const res = await request(t.app.getHttpServer()).get(path).expect(400);
      expect(res.body.error.code).toBe('invalid_request');
    }
  });

  it('refuses a bad locale', async () => {
    const res = await list('&locale=xx').expect(400);
    expect(res.body.error.code).toBe('invalid_request');
  });

  it('says when the timetable service is down', async () => {
    t.clock.advance(61 * 60_000);
    t.planner.error = new PlannerUnavailableError('down');
    const res = await list().expect(503);
    expect(res.body.error.code).toBe('planner_unavailable');
    t.planner.error = undefined;
  });
});
