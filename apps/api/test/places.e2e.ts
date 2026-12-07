import request from 'supertest';

import { GeocoderUnavailableError } from '../src/places/geocoder';
import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

const seaGarden = {
  id: 'W:1',
  name: 'Морска градина',
  address: 'Приморски, Варна',
  lat: 43.2081,
  lon: 27.9312,
};

describeWithDatabase('places', () => {
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());
  beforeEach(() => {
    t.geocoder.places = [seaGarden];
    t.geocoder.error = undefined;
    t.geocoder.calls = 0;
    t.clock.advance(2_000);
  });

  it('searches, with the point rounded, and caches the answer', async () => {
    const res = await http()
      .get('/v1/places/search')
      .query({ q: ' Морска ', lat: 43.20451, lon: 27.91037 })
      .expect(200);
    expect(res.body).toEqual({ places: [seaGarden] });
    expect(t.geocoder.lastNear).toEqual({ lat: 43.2, lon: 27.91 });

    await http()
      .get('/v1/places/search')
      .query({ q: 'морска', lat: 43.2049, lon: 27.9102 })
      .expect(200);
    expect(t.geocoder.calls).toBe(1);
  });

  it('ignores a search point outside Varna', async () => {
    await http().get('/v1/places/search').query({ q: 'Опера', lat: 42.69, lon: 23.32 }).expect(200);
    expect(t.geocoder.lastNear).toBeUndefined();
  });

  it('rejects a search that is too short or too long', async () => {
    await http().get('/v1/places/search').query({ q: 'a' }).expect(400);
    await http()
      .get('/v1/places/search')
      .query({ q: 'x'.repeat(101) })
      .expect(400);
  });

  it('keeps calls to the geocoder under its limit', async () => {
    const codes: number[] = [];
    for (let i = 0; i < 6; i++) {
      const res = await http()
        .get('/v1/places/search')
        .query({ q: `limit ${i}` });
      codes.push(res.status);
    }
    expect(codes.filter((c) => c === 200)).toHaveLength(4);
    expect(codes.filter((c) => c === 429)).toHaveLength(2);
  });

  it('names a point, and says when there is nothing or it is outside the area', async () => {
    const res = await http()
      .get('/v1/places/reverse')
      .query({ lat: 43.2081, lon: 27.9312 })
      .expect(200);
    expect(res.body).toEqual(seaGarden);

    t.geocoder.places = [];
    const none = await http()
      .get('/v1/places/reverse')
      .query({ lat: 43.21, lon: 27.92 })
      .expect(404);
    expect(none.body.error.code).toBe('place_not_found');

    const outside = await http()
      .get('/v1/places/reverse')
      .query({ lat: 42.69, lon: 23.32 })
      .expect(422);
    expect(outside.body.error.code).toBe('outside_service_area');
  });

  it('says when the geocoder is down', async () => {
    t.geocoder.error = new GeocoderUnavailableError('down');
    const res = await http().get('/v1/places/search').query({ q: 'down' }).expect(503);
    expect(res.body.error.code).toBe('geocoder_unavailable');
  });
});
