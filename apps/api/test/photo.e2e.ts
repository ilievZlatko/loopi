import request from 'supertest';

import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

/** The smallest valid JPEG start, padded: enough for the server's check. */
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);

describeWithDatabase('the profile photo', () => {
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

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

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
