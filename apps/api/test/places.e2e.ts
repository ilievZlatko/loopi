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
      .post('/v1/places/search')
      .send({ city: 'varna', q: ' Морска ', near: { lat: 43.20451, lon: 27.91037 } })
      .expect(200);
    expect(res.body).toEqual({ places: [seaGarden] });
    expect(t.geocoder.lastNear).toEqual({ lat: 43.2, lon: 27.91 });

    await http()
      .post('/v1/places/search')
      .send({ city: 'varna', q: 'морска', near: { lat: 43.2049, lon: 27.9102 } })
      .expect(200);
    expect(t.geocoder.calls).toBe(1);
  });

  it('ignores a search point outside the city', async () => {
    const query = { q: 'Опера', near: { lat: 42.69, lon: 23.32 } };
    await http()
      .post('/v1/places/search')
      .send({ ...query, city: 'varna' })
      .expect(200);
    expect(t.geocoder.lastNear).toBeUndefined();
    expect(t.geocoder.lastArea).toMatchObject({ minLat: 43.1 });

    // The same words in another city are another search.
    await http()
      .post('/v1/places/search')
      .send({ ...query, city: 'sofia' })
      .expect(200);
    expect(t.geocoder.lastNear).toEqual({ lat: 42.69, lon: 23.32 });
    expect(t.geocoder.lastArea).toMatchObject({ minLat: 42.45 });
  });

  it('takes the rider’s point only in the body, never in the address', async () => {
    await http().get('/v1/places/search?city=varna&q=Опера&lat=43.2&lon=27.9').expect(404);
    await http().get('/v1/places/reverse?lat=43.2&lon=27.9').expect(404);
  });

  it('rejects a search that is too short, too long, without a city or with a bad point', async () => {
    await http()
      .post('/v1/places/search')
      .send({ city: 'varna', q: 'Опера', near: { lat: 95, lon: 27.9 } })
      .expect(400);
    await http().post('/v1/places/search').send({ q: 'Опера' }).expect(400);
    await http().post('/v1/places/search').send({ city: 'varna', q: 'a' }).expect(400);
    await http()
      .post('/v1/places/search')
      .send({ city: 'varna', q: 'x'.repeat(101) })
      .expect(400);
  });

  it('keeps calls to the geocoder under its limit', async () => {
    const codes: number[] = [];
    for (let i = 0; i < 6; i++) {
      const res = await http()
        .post('/v1/places/search')
        .send({ city: 'varna', q: `limit ${i}` });
      codes.push(res.status);
    }
    expect(codes.filter((c) => c === 200)).toHaveLength(4);
    expect(codes.filter((c) => c === 429)).toHaveLength(2);
  });

  it('names a point, and says when there is nothing or it is outside the area', async () => {
    const res = await http()
      .post('/v1/places/reverse')
      .send({ lat: 43.2081, lon: 27.9312 })
      .expect(200);
    expect(res.body).toEqual(seaGarden);

    t.geocoder.places = [];
    const none = await http()
      .post('/v1/places/reverse')
      .send({ lat: 43.21, lon: 27.92 })
      .expect(404);
    expect(none.body.error.code).toBe('place_not_found');

    // Every city has names, not only one.
    t.geocoder.places = [seaGarden];
    await http().post('/v1/places/reverse').send({ lat: 42.69, lon: 23.32 }).expect(200);

    const outside = await http()
      .post('/v1/places/reverse')
      .send({ lat: 42.7, lon: 25.5 })
      .expect(422);
    expect(outside.body.error.code).toBe('outside_service_area');
  });

  it('says when the geocoder is down', async () => {
    t.geocoder.error = new GeocoderUnavailableError('down');
    const res = await http()
      .post('/v1/places/search')
      .send({ city: 'varna', q: 'down' })
      .expect(503);
    expect(res.body.error.code).toBe('geocoder_unavailable');
  });
});
