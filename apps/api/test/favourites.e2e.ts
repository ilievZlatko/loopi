import request from 'supertest';

import { MAX_FAVOURITES } from '../src/users/favourites.service';
import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

describeWithDatabase('favourites', () => {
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
  const line = (id: string) => `/v1/me/favourites/lines/${encodeURIComponent(id)}`;
  const stop = (id: string) => `/v1/me/favourites/stops/${encodeURIComponent(id)}`;

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('needs a rider', async () => {
    await http().get('/v1/me/favourites').expect(401);
    await http().put(line('varna:TASRUD_2')).expect(401);
  });

  it('stars and unstars lines and stops, oldest first, and keeps them per rider', async () => {
    const token = await register('fav@example.com');
    const other = await register('fav-other@example.com');

    expect((await http().get('/v1/me/favourites').set(auth(token)).expect(200)).body).toEqual({
      lines: [],
      stops: [],
    });

    await http().put(line('varna:TASRUD_60')).set(auth(token)).expect(200);
    t.clock.advance(1_000);
    await http().put(line('varna:TASRUD_2')).set(auth(token)).expect(200);
    t.clock.advance(1_000);
    const res = await http().put(stop('varna:1000')).set(auth(token)).expect(200);
    expect(res.body).toEqual({
      lines: ['varna:TASRUD_60', 'varna:TASRUD_2'],
      stops: ['varna:1000'],
    });

    // Starring again changes nothing.
    await http().put(line('varna:TASRUD_2')).set(auth(token)).expect(200);

    const removed = await http().delete(line('varna:TASRUD_60')).set(auth(token)).expect(200);
    expect(removed.body).toEqual({ lines: ['varna:TASRUD_2'], stops: ['varna:1000'] });
    // Removing one that isn't there changes nothing.
    await http().delete(stop('varna:9999')).set(auth(token)).expect(200);

    expect((await http().get('/v1/me/favourites').set(auth(other)).expect(200)).body).toEqual({
      lines: [],
      stops: [],
    });
  });

  it('rejects odd ids and too many favourites', async () => {
    const token = await register('fav-limit@example.com');
    await http().put(line('a b')).set(auth(token)).expect(400);
    await http().put(line('varna:a b')).set(auth(token)).expect(400);
    await http().put(line('ruse:1')).set(auth(token)).expect(400);
    await http()
      .put(stop(`varna:${'x'.repeat(100)}`))
      .set(auth(token))
      .expect(400);

    for (let i = 0; i < MAX_FAVOURITES; i++) {
      await http()
        .put(stop(`varna:${i}`))
        .set(auth(token))
        .expect(200);
    }
    const res = await http().put(stop('varna:extra')).set(auth(token)).expect(409);
    expect(res.body.error.code).toBe('too_many_favourites');
    // One already there is still fine.
    await http().put(stop('varna:0')).set(auth(token)).expect(200);
  });

  it('goes with the account', async () => {
    const token = await register('fav-gone@example.com');
    await http().put(line('varna:TASRUD_2')).set(auth(token)).expect(200);
    await http().delete('/v1/me').set(auth(token)).expect(204);
  });
});
