import request from 'supertest';

import type { IdTokenVerifier, ProviderIdentity } from '../src/auth/id-token.verifier';
import { TokenInvalidError } from '../src/auth/id-token.verifier';
import { DATABASE, type Database } from '../src/database/database';
import { DEFAULT_LIMIT } from '../src/common/rate-limits';
import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

const minute = 60_000;

/** A provider that accepts `good:<subject>` tokens. */
class FakeVerifier implements IdTokenVerifier {
  constructor(private readonly identities: Record<string, Omit<ProviderIdentity, 'subject'>>) {}

  async verify(idToken: string): Promise<ProviderIdentity> {
    const [kind, subject] = idToken.split(':');
    const identity = subject ? this.identities[subject] : undefined;
    if (kind !== 'good' || !subject || !identity) throw new TokenInvalidError();
    return { subject, ...identity };
  }
}

describeWithDatabase('auth', () => {
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());

  beforeAll(async () => {
    t = await createTestApp({
      google: new FakeVerifier({
        g1: { email: 'Ana@Example.com', emailVerified: true, name: 'Ana from Google' },
        g2: { email: 'new@example.com', emailVerified: true, name: 'New Person' },
        g3: { email: 'unverified@example.com', emailVerified: false },
        g4: {
          email: 'photo@example.com',
          emailVerified: true,
          name: 'Pia Photo',
          picture: 'https://lh3.googleusercontent.com/a/pia=s96-c',
        },
        g5: {
          email: 'noname@example.com',
          emailVerified: true,
          name: 'Nora From Google',
          picture: 'https://lh3.googleusercontent.com/a/nora=s96-c',
        },
      }),
    });
  });
  afterAll(() => t.close());

  const register = (email: string, password = 'correct horse', extra: object = {}) =>
    http()
      .post('/v1/auth/register')
      .send({ email, password, ...extra });

  it('reports health and the sign-in methods', async () => {
    await http().get('/v1/health').expect(200, { status: 'ok' });
    await http().get('/v1/auth/providers').expect(200, { email: true, google: true, apple: false });
  });

  it('reports the API unhealthy when it can’t reach the database', async () => {
    const db = t.app.get<Database>(DATABASE);
    const execute = jest.spyOn(db, 'execute').mockRejectedValueOnce(new Error('down'));
    const res = await http().get('/v1/health').expect(503);
    expect(res.body.error.code).toBe('unavailable');
    execute.mockRestore();
  });

  it('registers, signs in and reads /me', async () => {
    const created = await register(' Ana@Example.com ', 'correct horse', {
      display_name: 'Ana',
      locale: 'bg',
    }).expect(201);
    expect(created.body).toMatchObject({
      is_new_user: true,
      user: { email: 'ana@example.com', display_name: 'Ana', role: 'rider', locale: 'bg' },
    });

    const login = await http()
      .post('/v1/auth/login')
      .send({ email: 'ana@example.com', password: 'correct horse' })
      .expect(200);
    expect(login.body.is_new_user).toBe(false);

    const me = await http()
      .get('/v1/me')
      .set('Authorization', `Bearer ${login.body.access_token}`)
      .expect(200);
    expect(me.body.email).toBe('ana@example.com');
  });

  it('refuses bad input, short passwords and taken emails', async () => {
    const bad = await register('not-an-email').expect(400);
    expect(bad.body).toEqual({ error: { code: 'invalid_request', message: expect.any(String) } });
    expect((await register('short@example.com', 'short').expect(400)).body.error.code).toBe(
      'weak_password',
    );
    expect((await register('ana@example.com').expect(409)).body.error.code).toBe('email_taken');
    await http().post('/v1/auth/register').send({ email: 'x@example.com' }).expect(400);
  });

  it('answers a wrong password and an unknown email the same way', async () => {
    const wrong = await http()
      .post('/v1/auth/login')
      .send({ email: 'ana@example.com', password: 'wrong password' })
      .expect(401);
    const unknown = await http()
      .post('/v1/auth/login')
      .send({ email: 'nobody@example.com', password: 'wrong password' })
      .expect(401);
    expect(wrong.body).toEqual(unknown.body);
    expect(wrong.body.error.code).toBe('invalid_credentials');
  });

  it('locks the account after 10 wrong passwords, for 15 minutes', async () => {
    await register('lock@example.com').expect(201);
    for (let i = 0; i < 10; i++) {
      await http()
        .post('/v1/auth/login')
        .send({ email: 'lock@example.com', password: 'wrong password' })
        .expect(401);
    }
    const locked = await http()
      .post('/v1/auth/login')
      .send({ email: 'lock@example.com', password: 'correct horse' })
      .expect(429);
    expect(locked.body.error.code).toBe('rate_limited');
    expect(Number(locked.headers['retry-after'])).toBe(15 * 60);

    t.clock.advance(15 * minute);
    await http()
      .post('/v1/auth/login')
      .send({ email: 'lock@example.com', password: 'correct horse' })
      .expect(200);
  });

  it('swaps a refresh token once, and again within a day when the answer got lost', async () => {
    const send = (token: string) => http().post('/v1/auth/refresh').send({ refresh_token: token });
    const refresh = async (token: string) =>
      (await send(token).expect(200)).body.refresh_token as string;
    const refuse = async (token: string) =>
      expect((await send(token).expect(401)).body.error.code).toBe('token_invalid');
    const register = async (email: string) =>
      (
        await http()
          .post('/v1/auth/register')
          .send({ email, password: 'correct horse' })
          .expect(201)
      ).body.refresh_token as string;

    const first = await register('refresh@example.com');
    await refresh(first);
    t.clock.advance(23 * 60 * minute);
    const second = await refresh(first);
    expect(second).not.toBe(first);
    const third = await refresh(second);
    t.clock.advance(25 * 60 * minute);
    // Too late, so it counts as stolen and ends the session.
    await refuse(second);
    await refuse(third);

    // The answer somebody else caught is no good either.
    const start = await register('refresh-2@example.com');
    const caught = await refresh(start);
    const again = await refresh(start);
    await refuse(caught);
    await refuse(again);
  });

  it('expires access and refresh tokens', async () => {
    const session = (
      await http()
        .post('/v1/auth/login')
        .send({ email: 'ana@example.com', password: 'correct horse' })
        .expect(200)
    ).body;
    t.clock.advance(16 * minute);
    expect(
      (
        await http()
          .get('/v1/me')
          .set('Authorization', `Bearer ${session.access_token}`)
          .expect(401)
      ).body.error.code,
    ).toBe('unauthorized');
    t.clock.advance(30 * 24 * 60 * minute);
    await http()
      .post('/v1/auth/refresh')
      .send({ refresh_token: session.refresh_token })
      .expect(401);
  });

  it('signs out', async () => {
    const refresh = (token: string) =>
      http().post('/v1/auth/refresh').send({ refresh_token: token });
    const first = (
      await http()
        .post('/v1/auth/login')
        .send({ email: 'ana@example.com', password: 'correct horse' })
        .expect(200)
    ).body.refresh_token as string;
    const second = (await refresh(first).expect(200)).body.refresh_token as string;
    await http().post('/v1/auth/logout').send({ refresh_token: second }).expect(204);
    await http().post('/v1/auth/logout').send({ refresh_token: 'unknown' }).expect(204);
    await refresh(second).expect(401);
    // Nor as if its answer had got lost.
    await refresh(first).expect(401);
  });

  describe('forgot password', () => {
    const lastCode = () => /\b(\d{6})\b/.exec(t.mailer.sent.at(-1)!.text)![1]!;

    it('emails a code that sets a new password, ends other sessions and lifts a lock', async () => {
      await register('reset@example.com', 'old password', { locale: 'bg' }).expect(201);
      const other = (
        await http()
          .post('/v1/auth/login')
          .send({ email: 'reset@example.com', password: 'old password' })
          .expect(200)
      ).body;
      for (let i = 0; i < 10; i++) {
        await http()
          .post('/v1/auth/login')
          .send({ email: 'reset@example.com', password: 'wrong password' });
      }

      await http()
        .post('/v1/auth/password/forgot')
        .send({ email: 'reset@example.com' })
        .expect(202);
      const mail = t.mailer.sent.at(-1)!;
      expect(mail.to).toBe('reset@example.com');
      expect(mail.subject).toBe('Код за нова парола в Loopi');

      const reset = await http()
        .post('/v1/auth/password/reset')
        .send({ email: 'reset@example.com', code: lastCode(), password: 'new password' })
        .expect(200);
      expect(reset.body.user.email).toBe('reset@example.com');

      await http()
        .post('/v1/auth/refresh')
        .send({ refresh_token: other.refresh_token })
        .expect(401);
      await http()
        .post('/v1/auth/login')
        .send({ email: 'reset@example.com', password: 'new password' })
        .expect(200);
      // The code works once.
      expect(
        (
          await http()
            .post('/v1/auth/password/reset')
            .send({ email: 'reset@example.com', code: lastCode(), password: 'another one' })
            .expect(400)
        ).body.error.code,
      ).toBe('code_invalid');
    });

    it('answers unknown emails the same and sends one email a minute', async () => {
      const before = t.mailer.sent.length;
      await http()
        .post('/v1/auth/password/forgot')
        .send({ email: 'nobody@example.com' })
        .expect(202);
      expect(t.mailer.sent.length).toBe(before);

      t.clock.advance(minute);
      await http()
        .post('/v1/auth/password/forgot')
        .send({ email: 'reset@example.com' })
        .expect(202);
      await http()
        .post('/v1/auth/password/forgot')
        .send({ email: 'reset@example.com' })
        .expect(202);
      expect(t.mailer.sent.length).toBe(before + 1);
    });

    it('says so when no email can be sent, whoever asks', async () => {
      t.mailer.isOn = false;
      for (const email of ['ana@example.com', 'nobody@example.com']) {
        const res = await http().post('/v1/auth/password/forgot').send({ email }).expect(503);
        expect(res.body.error.code).toBe('mail_unavailable');
      }
      t.mailer.isOn = true;
    });

    it('uses a code up after 5 wrong tries and expires it after 15 minutes', async () => {
      t.clock.advance(minute);
      await http()
        .post('/v1/auth/password/forgot')
        .send({ email: 'reset@example.com' })
        .expect(202);
      const code = lastCode();
      const wrong = code === '000000' ? '111111' : '000000';
      for (let i = 0; i < 5; i++) {
        await http()
          .post('/v1/auth/password/reset')
          .send({ email: 'reset@example.com', code: wrong, password: 'new password 2' })
          .expect(400);
      }
      await http()
        .post('/v1/auth/password/reset')
        .send({ email: 'reset@example.com', code, password: 'new password 2' })
        .expect(400);

      t.clock.advance(minute);
      await http()
        .post('/v1/auth/password/forgot')
        .send({ email: 'reset@example.com' })
        .expect(202);
      const late = lastCode();
      t.clock.advance(15 * minute);
      await http()
        .post('/v1/auth/password/reset')
        .send({ email: 'reset@example.com', code: late, password: 'new password 2' })
        .expect(400);
    });
  });

  describe('Google and Apple', () => {
    const google = (subject: string, extra: object = {}) =>
      http()
        .post('/v1/auth/oauth/google')
        .send({ id_token: `good:${subject}`, ...extra });

    it('joins an account with the same verified email', async () => {
      const res = await google('g1').expect(200);
      expect(res.body).toMatchObject({ is_new_user: false, user: { email: 'ana@example.com' } });
      // Signing in again finds the linked identity.
      expect((await google('g1').expect(200)).body.user.id).toBe(res.body.user.id);
    });

    it('creates accounts, without an unverified email', async () => {
      const created = await google('g2', { locale: 'bg' }).expect(200);
      expect(created.body).toMatchObject({
        is_new_user: true,
        user: { email: 'new@example.com', display_name: 'New Person', locale: 'bg' },
      });
      const unverified = await google('g3', { display_name: 'Typed Name' }).expect(200);
      expect(unverified.body.user).toMatchObject({ email: null, display_name: 'Typed Name' });
    });

    it("fills a new account's name and photo from Google", async () => {
      t.photos.photos.add('https://lh3.googleusercontent.com/a/pia=s96-c');
      const res = await google('g4').expect(200);
      expect(res.body.user).toMatchObject({ display_name: 'Pia Photo' });
      expect(res.body.user.photo_updated_at).not.toBeNull();
      const photo = await http()
        .get('/v1/me/photo')
        .set('Authorization', `Bearer ${res.body.access_token}`)
        .expect(200);
      expect(photo.headers['content-type']).toBe('image/jpeg');
    });

    it('fills only what a joined account lacks, and skips a photo that fails', async () => {
      // Signed up with email and no name; Google's photo can't be loaded.
      await register('noname@example.com').expect(201);
      const res = await google('g5').expect(200);
      expect(res.body.user).toMatchObject({
        display_name: 'Nora From Google',
        photo_updated_at: null,
      });
      // Ana set her own name: Google's doesn't replace it.
      const ana = await google('g1').expect(200);
      expect(ana.body.user.display_name).not.toBe('Ana from Google');
    });

    it('refuses bad tokens and providers that are off', async () => {
      expect(
        (await http().post('/v1/auth/oauth/google').send({ id_token: 'bad' }).expect(401)).body
          .error.code,
      ).toBe('token_invalid');
      expect(
        (await http().post('/v1/auth/oauth/apple').send({ id_token: 'x' }).expect(404)).body.error
          .code,
      ).toBe('provider_disabled');
      await http().post('/v1/auth/oauth/facebook').send({ id_token: 'x' }).expect(400);
    });
  });

  it('answers unknown routes and missing tokens in the error shape', async () => {
    expect((await http().get('/v1/nope').expect(404)).body.error.code).toBe('not_found');
    expect((await http().get('/v1/me').expect(401)).body.error.code).toBe('unauthorized');
  });
});

describeWithDatabase('rate limits', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('allows 10 sign-ups a minute from one address', async () => {
    for (let i = 0; i < 10; i++) {
      await request(t.app.getHttpServer())
        .post('/v1/auth/register')
        .send({ email: `rider${i}@example.com`, password: 'correct horse' })
        .expect(201);
    }
    const limited = await request(t.app.getHttpServer())
      .post('/v1/auth/register')
      .send({ email: 'rider10@example.com', password: 'correct horse' })
      .expect(429);
    expect(limited.body.error.code).toBe('rate_limited');
    expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('limits signed-in routes too, loosely: many riders can share an address', async () => {
    const http = () => request(t.app.getHttpServer());
    const { access_token } = (
      await http()
        .post('/v1/auth/login')
        .send({ email: 'rider0@example.com', password: 'correct horse' })
        .expect(200)
    ).body as { access_token: string };
    const me = () => http().get('/v1/me').set('Authorization', `Bearer ${access_token}`);
    for (let i = 0; i < DEFAULT_LIMIT; i++) await me().expect(200);
    const limited = await me().expect(429);
    expect(limited.body.error.code).toBe('rate_limited');
  });
});
