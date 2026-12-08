import request from 'supertest';

import { PlannerUnavailableError } from '../src/journeys/trip-planner';
import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

describeWithDatabase('stops', () => {
  let t: TestApp;
  const list = (query = '') => request(t.app.getHttpServer()).get(`/v1/stops${query}`);

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('lists the stops in the rider’s language, with no sign-in, and keeps them an hour', async () => {
    t.planner.stopList = [
      { id: '1:1000', name: 'ДЕВНЯ /ЗА КВАРТАЛИ/ DEVNYA', lat: 43.24562, lon: 27.85674 },
    ];
    const bg = await list().expect(200);
    expect(bg.body).toEqual({
      stops: [{ id: '1:1000', name: 'Девня', lat: 43.24562, lon: 27.85674 }],
    });
    const en = await list('?locale=en').expect(200);
    expect(en.body.stops[0].name).toBe('Devnya');
    expect(t.planner.stopCalls).toBe(1);

    t.clock.advance(61 * 60_000);
    await list().expect(200);
    expect(t.planner.stopCalls).toBe(2);
  });

  it('refuses a bad locale', async () => {
    const res = await list('?locale=xx').expect(400);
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
