import request from 'supertest';

import { MAX_SAVED } from '../src/users/saved.service';
import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

const id = (n: number) => `01938a5e-7c2b-7d1e-9f3a-${String(n).padStart(12, '0')}`;

describeWithDatabase('what a rider saved', () => {
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const register = async (email: string) =>
    (
      (
        await http()
          .post('/v1/auth/register')
          .send({ email, password: 'correct horse' })
          .expect(201)
      ).body as { access_token: string }
    ).access_token;
  const change = async (token: string, body: object) =>
    (await http().post('/v1/me/saved').set(auth(token)).send(body).expect(200)).body;
  const list = async (token: string) =>
    (await http().get('/v1/me/saved').set(auth(token)).expect(200)).body;

  const home = {
    id: id(1),
    kind: 'home',
    name: 'Home',
    address: 'Chaika',
    lat: 43.23,
    lon: 27.95,
  };
  const nothing = { lines: [], stops: [], places: [] };

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('needs a rider', async () => {
    await http().get('/v1/me/saved').expect(401);
    await http()
      .post('/v1/me/saved')
      .send({ add_lines: ['varna:TASRUD_2'] })
      .expect(401);
  });

  it('adds and removes, the oldest first, and keeps it to the rider', async () => {
    const token = await register('saved@example.com');
    const other = await register('saved-other@example.com');
    expect(await list(token)).toEqual(nothing);

    await change(token, { add_lines: ['varna:TASRUD_60', 'sofia:A1'] });
    t.clock.advance(1_000);
    const all = await change(token, {
      add_lines: ['varna:TASRUD_2'],
      add_stops: ['varna:1000'],
      put_places: [home],
    });
    expect(all).toEqual({
      lines: ['varna:TASRUD_60', 'sofia:A1', 'varna:TASRUD_2'],
      stops: ['varna:1000'],
      places: [{ ...home, city: 'varna' }],
    });
    expect(await list(token)).toEqual(all);
    expect(await list(other)).toEqual(nothing);

    expect(
      await change(token, {
        remove_lines: ['varna:TASRUD_60', 'varna:unknown'],
        remove_stops: ['varna:1000'],
        remove_places: [home.id],
      }),
    ).toEqual({ lines: ['sofia:A1', 'varna:TASRUD_2'], stops: [], places: [] });
  });

  it('changes nothing more when a phone asks again', async () => {
    const token = await register('saved-again@example.com');
    const body = { add_lines: ['varna:TASRUD_2'], put_places: [home], remove_stops: ['varna:1'] };
    const first = await change(token, body);
    t.clock.advance(1_000);
    expect(await change(token, body)).toEqual(first);
    expect(await change(token, {})).toEqual(first);
  });

  it('changes a place, and lets a new home take the place of the old one', async () => {
    const token = await register('saved-home@example.com');
    await change(token, { put_places: [home, { ...home, id: id(2), kind: 'other', name: 'Ana' }] });

    const moved = await change(token, {
      put_places: [{ ...home, address: ' Levski ', lat: 43.2 }],
    });
    expect(moved.places[0]).toEqual({ ...home, address: 'Levski', lat: 43.2, city: 'varna' });

    t.clock.advance(1_000);
    const replaced = await change(token, { put_places: [{ ...home, id: id(3) }] });
    expect(replaced.places.map((p: { id: string }) => p.id)).toEqual([id(2), id(3)]);
  });

  it('lets two riders have a place with the same id', async () => {
    const [one, two] = [await register('one@example.com'), await register('two@example.com')];
    await change(one, { put_places: [home] });
    await change(two, { put_places: [{ ...home, name: 'Theirs' }] });
    expect((await list(one)).places[0].name).toBe('Home');
    await change(two, { remove_places: [home.id] });
    expect((await list(one)).places).toHaveLength(1);
  });

  it('refuses what it can’t read, and then changes nothing', async () => {
    const token = await register('saved-bad@example.com');
    for (const bad of [
      { add_lines: ['varna:a b'] },
      { add_lines: ['ruse:1'] },
      { add_stops: 'varna:1' },
      { put_places: [{ ...home, kind: 'cinema' }] },
      { put_places: [{ ...home, name: '  ' }] },
      { put_places: [{ ...home, lat: 91 }] },
      { put_places: [{ ...home, id: 'home' }] },
      { remove_places: ['home'] },
    ]) {
      const res = await http()
        .post('/v1/me/saved')
        .set(auth(token))
        .send({ add_lines: ['varna:TASRUD_2'], ...bad })
        .expect(400);
      expect(res.body.error.code).toBe('invalid_request');
    }
    expect(await list(token)).toEqual(nothing);
  });

  it('has a limit', async () => {
    const token = await register('saved-limit@example.com');
    const stops = Array.from({ length: MAX_SAVED }, (_, i) => `varna:${i}`);
    await change(token, { add_stops: stops });
    const res = await http()
      .post('/v1/me/saved')
      .set(auth(token))
      .send({ add_stops: ['varna:extra'] })
      .expect(409);
    expect(res.body.error.code).toBe('too_many_saved');
    // One less makes room.
    const all = await change(token, { remove_stops: ['varna:0'], add_stops: ['varna:extra'] });
    expect(all.stops).toHaveLength(MAX_SAVED);
  });
});
