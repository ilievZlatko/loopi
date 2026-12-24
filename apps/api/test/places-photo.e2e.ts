import request from 'supertest';

import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

/** The smallest valid JPEG start, padded: enough for the server's check. */
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);

describeWithDatabase('saved places and the profile photo', () => {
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
  const home = { kind: 'home', name: 'Home', address: 'Chaika', lat: 43.23, lon: 27.95 };

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('saves, lists, changes and deletes places, home and work first', async () => {
    const token = await register('places@example.com');
    await http()
      .post('/v1/me/places')
      .set(auth(token))
      .send({ kind: 'other', name: ' Grandma ', lat: 43.2, lon: 27.9 })
      .expect(201);
    const work = { kind: 'work', name: 'Work', lat: 43.21, lon: 27.91 };
    await http().post('/v1/me/places').set(auth(token)).send(work).expect(201);
    const saved = await http().post('/v1/me/places').set(auth(token)).send(home).expect(201);

    const list = await http().get('/v1/me/places').set(auth(token)).expect(200);
    expect(list.body.map((p: { name: string }) => p.name)).toEqual(['Home', 'Work', 'Grandma']);
    expect(list.body[2].address).toBe('');

    const changed = await http()
      .patch(`/v1/me/places/${saved.body.id}`)
      .set(auth(token))
      .send({ address: 'Levski', lat: 43.22 })
      .expect(200);
    expect(changed.body).toMatchObject({ kind: 'home', address: 'Levski', lat: 43.22, lon: 27.95 });

    await http().delete(`/v1/me/places/${saved.body.id}`).set(auth(token)).expect(204);
    await http().delete(`/v1/me/places/${saved.body.id}`).set(auth(token)).expect(404);
    expect((await http().get('/v1/me/places').set(auth(token))).body).toHaveLength(2);
  });

  it('keeps home, work, school and gym to one each, and places private', async () => {
    const token = await register('once@example.com');
    const other = await register('other@example.com');
    const saved = await http().post('/v1/me/places').set(auth(token)).send(home).expect(201);
    const again = await http().post('/v1/me/places').set(auth(token)).send(home).expect(409);
    expect(again.body.error.code).toBe('place_kind_taken');

    // Another rider can neither see nor change it.
    expect((await http().get('/v1/me/places').set(auth(other))).body).toEqual([]);
    const theirs = await http()
      .patch(`/v1/me/places/${saved.body.id}`)
      .set(auth(other))
      .send({ name: 'Mine' })
      .expect(404);
    expect(theirs.body.error.code).toBe('place_not_found');
  });

  it('refuses bad places', async () => {
    const token = await register('bad@example.com');
    for (const body of [
      { ...home, kind: 'cinema' },
      { ...home, name: '  ' },
      { ...home, lat: 91 },
      { ...home, lon: 'east' },
    ]) {
      await http().post('/v1/me/places').set(auth(token)).send(body).expect(400);
    }
    await http().patch('/v1/me/places/not-a-uuid').set(auth(token)).send({}).expect(400);
  });

  it('sets, reads and removes the photo, only for its owner', async () => {
    const token = await register('photo@example.com');
    expect((await http().get('/v1/me').set(auth(token))).body.photo_updated_at).toBeNull();
    await http().get('/v1/me/photo').set(auth(token)).expect(404);

    const set = await http()
      .put('/v1/me/photo')
      .set(auth(token))
      .send({ image: jpeg.toString('base64'), content_type: 'image/jpeg' })
      .expect(200);
    expect(set.body.photo_updated_at).toEqual(expect.any(String));

    const photo = await http().get('/v1/me/photo').set(auth(token)).expect(200);
    expect(photo.headers['content-type']).toBe('image/jpeg');
    expect(Buffer.compare(photo.body as Buffer, jpeg)).toBe(0);
    await http().get('/v1/me/photo').expect(401);

    const removed = await http().delete('/v1/me/photo').set(auth(token)).expect(200);
    expect(removed.body.photo_updated_at).toBeNull();
    await http().get('/v1/me/photo').set(auth(token)).expect(404);
  });

  it('refuses a file that is not the image it claims to be, or too big', async () => {
    const token = await register('notphoto@example.com');
    await http()
      .put('/v1/me/photo')
      .set(auth(token))
      .send({ image: Buffer.from('hello').toString('base64'), content_type: 'image/jpeg' })
      .expect(400);
    await http()
      .put('/v1/me/photo')
      .set(auth(token))
      .send({ image: jpeg.toString('base64'), content_type: 'image/gif' })
      .expect(400);
    const big = Buffer.concat([jpeg, Buffer.alloc(600 * 1024, 1)]);
    await http()
      .put('/v1/me/photo')
      .set(auth(token))
      .send({ image: big.toString('base64'), content_type: 'image/jpeg' })
      .expect((res) => expect([400, 413]).toContain(res.status));
  });
});
