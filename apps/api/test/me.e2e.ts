import request from 'supertest';

import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

describeWithDatabase('the rider’s account', () => {
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const register = async (email: string, display_name?: string) =>
    (
      await http()
        .post('/v1/auth/register')
        .send({ email, password: 'correct horse', display_name })
        .expect(201)
    ).body as { access_token: string; refresh_token: string };

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('changes the name and language', async () => {
    const { access_token } = await register('nina@example.com', 'Nina');
    const res = await http()
      .patch('/v1/me')
      .set(auth(access_token))
      .send({ display_name: '  Nina Ivanova ', locale: 'bg' })
      .expect(200);
    expect(res.body).toMatchObject({ display_name: 'Nina Ivanova', locale: 'bg' });

    const again = await http().patch('/v1/me').set(auth(access_token)).send({}).expect(200);
    expect(again.body).toMatchObject({ display_name: 'Nina Ivanova', locale: 'bg' });
    for (const locale of ['uk', 'de']) {
      const res = await http().patch('/v1/me').set(auth(access_token)).send({ locale }).expect(200);
      expect(res.body.locale).toBe(locale);
    }

    await http().patch('/v1/me').set(auth(access_token)).send({ display_name: null }).expect(200);
    expect((await http().get('/v1/me').set(auth(access_token))).body.display_name).toBeNull();
  });

  it('refuses an empty or too long name and an unknown language', async () => {
    const { access_token } = await register('pavel@example.com');
    for (const body of [
      { display_name: '   ' },
      { display_name: 'x'.repeat(101) },
      { locale: 'fr' },
    ]) {
      const res = await http().patch('/v1/me').set(auth(access_token)).send(body).expect(400);
      expect(res.body.error.code).toBe('invalid_request');
    }
  });

  it('deletes the account and everything of the rider’s', async () => {
    const sender = await register('gone@example.com', 'Gone');
    await http()
      .post('/v1/me/saved')
      .set(auth(sender.access_token))
      .send({ add_stops: ['varna:1000'] })
      .expect(200);

    await http().delete('/v1/me').set(auth(sender.access_token)).expect(204);

    await http().get('/v1/me').set(auth(sender.access_token)).expect(401);
    await http().post('/v1/auth/refresh').send({ refresh_token: sender.refresh_token }).expect(401);
    await http()
      .post('/v1/auth/login')
      .send({ email: 'gone@example.com', password: 'correct horse' })
      .expect(401);

    // The email is free for a new account.
    await register('gone@example.com');
  });

  it('needs a signed-in rider', async () => {
    await http().patch('/v1/me').send({ display_name: 'X' }).expect(401);
    await http().delete('/v1/me').expect(401);
  });
});
