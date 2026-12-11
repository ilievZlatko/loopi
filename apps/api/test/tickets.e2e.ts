import { generateKeyPairSync } from 'node:crypto';

import request from 'supertest';

import { buildFrame, checkFrame } from '../src/signing/ticket-qr';

import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

const minute = 60_000;

describeWithDatabase('tickets and orders', () => {
  let t: TestApp;
  let token: string;
  let other: string;
  let n = 0;
  const http = () => request(t.app.getHttpServer());
  const key = () => `key-${++n}-abcdef`;

  const buy = (body: object, idempotencyKey: string | null = key(), as = token) => {
    const req = http().post('/v1/orders').set('Authorization', `Bearer ${as}`);
    if (idempotencyKey) req.set('Idempotency-Key', idempotencyKey);
    return req.send({ riders: 1, activate_now: false, payment_method: 'test_card', ...body });
  };
  const myTickets = async (as = token) =>
    (await http().get('/v1/tickets').set('Authorization', `Bearer ${as}`).expect(200)).body
      .tickets as { id: string; status: string; product_code: string; order_id: string }[];
  const activate = (ticketId: string, as = token, forCompanion?: boolean) =>
    http()
      .post('/v1/tickets/activate')
      .set('Authorization', `Bearer ${as}`)
      .send({ ticket_id: ticketId, for_companion: forCompanion });
  const register = async (email: string) =>
    (await http().post('/v1/auth/register').send({ email, password: 'correct horse' }).expect(201))
      .body.access_token as string;

  beforeAll(async () => {
    t = await createTestApp();
    token = await register('rider@example.com');
    other = await register('friend@example.com');
  });

  const login = async (email: string) =>
    (await http().post('/v1/auth/login').send({ email, password: 'correct horse' }).expect(200))
      .body.access_token as string;
  /** Moves time on, signing both riders in again: access tokens last 15 minutes. */
  const advance = async (ms: number) => {
    t.clock.advance(ms);
    token = await login('rider@example.com');
    other = await login('friend@example.com');
  };
  afterAll(() => t.close());

  it('lists the six ticket types with placeholder prices', async () => {
    const res = await http().get('/v1/products').expect(200);
    expect(res.body.products.map((p: { code: string }) => p.code)).toEqual([
      'M30',
      'H1',
      'HALF',
      'DAY',
      'WEEK',
      'MONTH',
    ]);
    expect(res.body.products[0]).toEqual({
      code: 'M30',
      duration_minutes: 30,
      price_cents: 80,
      group: true,
      shareable: true,
    });
    expect(res.body.products[4]).toMatchObject({ code: 'WEEK', group: false });
  });

  it('buys a group ticket: one ready ticket per rider, paid once', async () => {
    const res = await buy({ product_code: 'M30', riders: 3 }).expect(201);
    expect(res.body).toMatchObject({
      product_code: 'M30',
      riders: 3,
      unit_price_cents: 80,
      total_cents: 240,
      activate_now: false,
      payment_label: 'Test card ·· 4242',
    });
    expect(res.body.tickets).toHaveLength(3);
    expect(res.body.tickets.every((x: { status: string }) => x.status === 'ready')).toBe(true);
    expect(t.payments.charges.at(-1)).toMatchObject({ amountCents: 240 });
  });

  it('never pays twice for the same key, and refuses a key reused for something else', async () => {
    const k = key();
    const charges = t.payments.charges.length;
    const first = await buy({ product_code: 'H1', riders: 2 }, k).expect(201);
    const again = await buy({ product_code: 'H1', riders: 2 }, k).expect(201);
    expect(again.body.id).toBe(first.body.id);
    expect(again.body.tickets.map((x: { id: string }) => x.id).sort()).toEqual(
      first.body.tickets.map((x: { id: string }) => x.id).sort(),
    );
    expect(t.payments.charges.length).toBe(charges + 1);

    const reused = await buy({ product_code: 'DAY', riders: 2 }, k).expect(422);
    expect(reused.body.error.code).toBe('idempotency_key_reused');
  });

  it('recovers from a declined payment with a new key', async () => {
    const k = key();
    const declined = await buy(
      { product_code: 'H1', payment_method: 'test_card_declined' },
      k,
    ).expect(402);
    expect(declined.body.error.code).toBe('payment_declined');
    // The same key keeps its answer; a new one can pay.
    await buy({ product_code: 'H1', payment_method: 'test_card_declined' }, k).expect(402);
    await buy({ product_code: 'H1' }).expect(201);
    const orders = await http()
      .get('/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(orders.body.orders.every((o: { payment_label: string }) => o.payment_label !== '')).toBe(
      true,
    );
  });

  it('refuses a pass for more than one rider, an unknown ticket, and a missing key', async () => {
    expect((await buy({ product_code: 'WEEK', riders: 2 }).expect(422)).body.error.code).toBe(
      'personal_ticket',
    );
    expect((await buy({ product_code: 'YEAR' }).expect(404)).body.error.code).toBe(
      'product_not_found',
    );
    await buy({ product_code: 'M30' }, null).expect(400);
    await buy({ product_code: 'M30', riders: 9 }).expect(400);
    await http().post('/v1/orders').set('Idempotency-Key', key()).send({}).expect(401);
  });

  it('activates a whole group, keeps it active on a retry, and expires it on time', async () => {
    const res = await buy({ product_code: 'M30', riders: 2 }).expect(201);
    const [a] = res.body.tickets;
    const started = await activate(a.id).expect(200);
    expect(started.body.tickets).toHaveLength(2);
    expect(started.body.tickets.every((x: { status: string }) => x.status === 'active')).toBe(true);

    await advance(10 * minute);
    const again = await activate(a.id).expect(200);
    expect(again.body.tickets[0].activated_at).toBe(started.body.tickets[0].activated_at);

    await advance(21 * minute);
    const mine = await myTickets();
    expect(mine.filter((x) => x.order_id === a.order_id).map((x) => x.status)).toEqual([
      'expired',
      'expired',
    ]);
    expect((await activate(a.id).expect(409)).body.error.code).toBe('ticket_expired');
  });

  it('starts a ticket at purchase when asked', async () => {
    const res = await buy({ product_code: 'DAY', activate_now: true }).expect(201);
    expect(res.body.tickets[0]).toMatchObject({ status: 'active' });
    expect(
      Date.parse(res.body.tickets[0].valid_until) - Date.parse(res.body.tickets[0].activated_at),
    ).toBe(24 * 60 * minute);
  });

  it('runs one pass at a time: a second waits as ready', async () => {
    await buy({ product_code: 'WEEK', activate_now: true }, key(), other).expect(201);
    const second = await buy({ product_code: 'MONTH', activate_now: true }, key(), other).expect(
      201,
    );
    expect(second.body.tickets[0].status).toBe('ready');
    expect((await activate(second.body.tickets[0].id, other).expect(409)).body.error.code).toBe(
      'ticket_already_active',
    );
    await advance(7 * 24 * 60 * minute);
    await activate(second.body.tickets[0].id, other).expect(200);
  });

  it("keeps riders' tickets apart", async () => {
    const mine = await myTickets();
    expect((await activate(mine[0]!.id, other).expect(404)).body.error.code).toBe(
      'ticket_not_found',
    );
    const theirs = await myTickets(other);
    expect(theirs.every((x) => !mine.some((m) => m.id === x.id))).toBe(true);
  });

  it('runs one ticket at a time for the rider, and more only for companions', async () => {
    let solo = await register('solo@example.com');
    const own = await buy({ product_code: 'H1', activate_now: true }, key(), solo).expect(201);
    expect(own.body.tickets[0]).toMatchObject({ status: 'active', for_companion: false });

    // Bought to start now while their own runs: it waits as ready.
    const day = await buy({ product_code: 'DAY', activate_now: true }, key(), solo).expect(201);
    expect(day.body.tickets[0].status).toBe('ready');
    const dayId = day.body.tickets[0].id as string;
    expect((await activate(dayId, solo).expect(409)).body.error.code).toBe('ticket_already_active');

    const forFriend = await activate(dayId, solo, true).expect(200);
    expect(forFriend.body.tickets[0]).toMatchObject({ status: 'active', for_companion: true });

    const week = (await buy({ product_code: 'WEEK' }, key(), solo).expect(201)).body.tickets[0]
      .id as string;
    expect((await activate(week, solo, true).expect(422)).body.error.code).toBe('personal_ticket');
    expect((await activate(week, solo).expect(409)).body.error.code).toBe('ticket_already_active');

    // Their own ticket has ended; the companion's day ticket doesn't hold them back.
    await advance(60 * minute);
    solo = await login('solo@example.com');
    const started = await activate(week, solo).expect(200);
    expect(started.body.tickets[0]).toMatchObject({ status: 'active', for_companion: false });
  });

  /** Lets the rider's own tickets run out, so the next one can start. */
  const rideOver = () => advance(24 * 60 * minute);

  describe('credentials for the offline QR', () => {
    const phone = generateKeyPairSync('ed25519');
    const phoneKey = phone.publicKey.export({ format: 'der', type: 'spki' }).subarray(-32);
    const credential = (ticketId: string, as = token) =>
      http().get(`/v1/tickets/${ticketId}/credential`).set('Authorization', `Bearer ${as}`);
    const registerPhone = (publicKey: string, as = token) =>
      http()
        .put('/v1/me/device')
        .set('Authorization', `Bearer ${as}`)
        .send({ public_key: publicKey });
    const serverKeys = async () => {
      const res = await http().get('/v1/ticket-keys').expect(200);
      return new Map(
        (res.body.keys as { key_id: string; public_key: string }[]).map((k) => [
          k.key_id,
          Buffer.from(k.public_key, 'base64url'),
        ]),
      );
    };

    it('refuses a key that is not 32 bytes', async () => {
      await registerPhone('too-short').expect(400);
    });

    it('asks for the phone first, and for an active ticket', async () => {
      await rideOver();
      const ready = (await buy({ product_code: 'H1' }).expect(201)).body.tickets[0].id as string;
      expect((await credential(ready).expect(409)).body.error.code).toBe('ticket_not_active');
      await activate(ready).expect(200);
      const thirdToken = await register('third@example.com');
      const theirs = (
        await buy({ product_code: 'M30', activate_now: true }, key(), thirdToken).expect(201)
      ).body.tickets[0].id as string;
      expect((await credential(theirs, thirdToken).expect(409)).body.error.code).toBe('no_device');
    });

    it('signs a credential a checker accepts offline, covering every rider', async () => {
      await rideOver();
      await registerPhone(phoneKey.toString('base64url')).expect(204);
      const bought = await buy({ product_code: 'M30', riders: 3, activate_now: true }).expect(201);
      const res = await credential(bought.body.tickets[1].id).expect(200);
      expect(res.body.ticket_ids).toHaveLength(3);
      expect(res.body).toMatchObject({ product_code: 'M30' });

      const keys = await serverKeys();
      const now = Math.floor(t.clock.now().getTime() / 1000);
      const frame = buildFrame(res.body.credential, phone.privateKey, now);
      expect(checkFrame(frame, keys, now + 5)).toMatchObject({
        ok: true,
        credential: { productCode: 'M30', ticketIds: res.body.ticket_ids },
      });
      expect(checkFrame(frame, keys, now + 46)).toMatchObject({ ok: false, reason: 'stale_frame' });
      const end = Math.floor(Date.parse(res.body.valid_until) / 1000);
      expect(
        checkFrame(buildFrame(res.body.credential, phone.privateKey, end), keys, end),
      ).toMatchObject({
        ok: false,
        reason: 'expired',
      });
    });

    it("refuses a frame signed by a phone the credential wasn't issued to", async () => {
      await rideOver();
      const bought = await buy({ product_code: 'H1', activate_now: true }).expect(201);
      const res = await credential(bought.body.tickets[0].id).expect(200);
      const thief = generateKeyPairSync('ed25519');
      const now = Math.floor(t.clock.now().getTime() / 1000);
      expect(
        checkFrame(buildFrame(res.body.credential, thief.privateKey, now), await serverKeys(), now),
      ).toMatchObject({ ok: false, reason: 'bad_device_signature' });
    });

    it("doesn't sign another rider's ticket", async () => {
      const mine = (await buy({ product_code: 'H1', activate_now: true }).expect(201)).body
        .tickets[0].id as string;
      expect((await credential(mine, other).expect(404)).body.error.code).toBe('ticket_not_found');
    });
  });
});
