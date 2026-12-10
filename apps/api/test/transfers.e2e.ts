import request from 'supertest';

import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

const hour = 3_600_000;

interface TicketBody {
  id: string;
  status: string;
  order_id: string;
  shared_until: string | null;
}

describeWithDatabase('sharing tickets', () => {
  let t: TestApp;
  let sender: string;
  let friend: string;
  let n = 0;
  const http = () => request(t.app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  const buy = async (body: object, as = sender) =>
    (
      await http()
        .post('/v1/orders')
        .set(auth(as))
        .set('Idempotency-Key', `share-${++n}-abcdef`)
        .send({ riders: 1, activate_now: false, payment_method: 'test_card', ...body })
        .expect(201)
    ).body;
  const ticketsOf = async (as: string) =>
    (await http().get('/v1/tickets').set(auth(as)).expect(200)).body.tickets as TicketBody[];
  const share = (ticketId: string, count: number, as = sender) =>
    http().post('/v1/transfers').set(auth(as)).send({ ticket_id: ticketId, count });
  const buyGroup = async (riders: number) =>
    (await buy({ product_code: 'H1', riders })).tickets as TicketBody[];

  beforeAll(async () => {
    t = await createTestApp();
    const register = async (email: string, display_name: string) =>
      (
        await http()
          .post('/v1/auth/register')
          .send({ email, password: 'correct horse', display_name })
          .expect(201)
      ).body.access_token as string;
    sender = await register('maria@example.com', 'Maria Petrova');
    friend = await register('ivan@example.com', 'Ivan');
  });
  afterAll(() => t.close());

  const signInAgain = async () => {
    const login = async (email: string) =>
      (await http().post('/v1/auth/login').send({ email, password: 'correct horse' }).expect(200))
        .body.access_token as string;
    sender = await login('maria@example.com');
    friend = await login('ivan@example.com');
  };

  it('holds the shared tickets and gives the code once', async () => {
    const group = await buyGroup(3);
    const res = await share(group[0]!.id, 2).expect(201);
    expect(res.body.code).toMatch(/^[A-HJKMNP-Z2-9]{7}$/);
    expect(res.body.link).toBe(`loopi://claim/${res.body.code}`);
    expect(res.body.transfer).toMatchObject({ ticket_count: 2, status: 'pending' });

    const mine = (await ticketsOf(sender)).filter((x) => x.order_id === group[0]!.order_id);
    expect(mine.filter((x) => x.status === 'shared')).toHaveLength(2);
    expect(mine.filter((x) => x.status === 'ready')).toHaveLength(1);

    const pending = (await http().get('/v1/transfers').set(auth(sender)).expect(200)).body;
    expect(pending.transfers.map((x: { id: string }) => x.id)).toContain(res.body.transfer.id);
  });

  it('shows a friend who shared what, then moves the tickets to them once', async () => {
    const group = await buyGroup(2);
    const { code } = (await share(group[0]!.id, 1).expect(201)).body;

    const preview = await http()
      .get(`/v1/transfers/${code.toLowerCase()}`)
      .set(auth(friend))
      .expect(200);
    expect(preview.body).toMatchObject({
      product_code: 'H1',
      ticket_count: 1,
      duration_minutes: 60,
      status: 'pending',
      sender_name: 'Maria',
      own: false,
    });

    const claimed = await http().post(`/v1/transfers/${code}/claim`).set(auth(friend)).expect(200);
    expect(claimed.body.tickets).toHaveLength(1);
    expect(claimed.body.tickets[0]).toMatchObject({ status: 'ready', shared_until: null });

    const again = await http().post(`/v1/transfers/${code}/claim`).set(auth(friend)).expect(409);
    expect(again.body.error.code).toBe('transfer_claimed');

    const senderLeft = (await ticketsOf(sender)).filter((x) => x.order_id === group[0]!.order_id);
    expect(senderLeft).toHaveLength(1);
    expect(senderLeft[0]!.status).toBe('ready');
  });

  it('activates only the tickets each rider holds, so the group QR shrinks', async () => {
    const group = await buyGroup(3);
    const { code } = (await share(group[0]!.id, 1).expect(201)).body;
    await http().post(`/v1/transfers/${code}/claim`).set(auth(friend)).expect(200);

    const kept = (await ticketsOf(sender)).filter((x) => x.order_id === group[0]!.order_id);
    const activated = await http()
      .post('/v1/tickets/activate')
      .set(auth(sender))
      .send({ ticket_id: kept[0]!.id })
      .expect(200);
    expect(activated.body.tickets).toHaveLength(2);
    expect(activated.body.tickets.every((x: TicketBody) => x.status === 'active')).toBe(true);

    const friends = (await ticketsOf(friend)).filter((x) => x.order_id === group[0]!.order_id);
    expect(friends).toHaveLength(1);
    expect(friends[0]!.status).toBe('ready');
  });

  it('keeps a shared ticket from being activated while it waits', async () => {
    const group = await buyGroup(1);
    await share(group[0]!.id, 1).expect(201);
    const res = await http()
      .post('/v1/tickets/activate')
      .set(auth(sender))
      .send({ ticket_id: group[0]!.id })
      .expect(409);
    expect(res.body.error.code).toBe('ticket_shared');
  });

  it('gives the tickets back when the sender revokes, and the code stops working', async () => {
    const group = await buyGroup(1);
    const created = (await share(group[0]!.id, 1).expect(201)).body;
    await http().delete(`/v1/transfers/${created.transfer.id}`).set(auth(sender)).expect(204);
    await http().delete(`/v1/transfers/${created.transfer.id}`).set(auth(sender)).expect(204);

    const back = (await ticketsOf(sender)).find((x) => x.id === group[0]!.id);
    expect(back?.status).toBe('ready');
    const claim = await http()
      .post(`/v1/transfers/${created.code}/claim`)
      .set(auth(friend))
      .expect(409);
    expect(claim.body.error.code).toBe('transfer_revoked');
  });

  it('gives the tickets back after 24 hours', async () => {
    const group = await buyGroup(1);
    const { code } = (await share(group[0]!.id, 1).expect(201)).body;
    t.clock.advance(24 * hour);
    await signInAgain();

    const back = (await ticketsOf(sender)).find((x) => x.id === group[0]!.id);
    expect(back?.status).toBe('ready');
    const claim = await http().post(`/v1/transfers/${code}/claim`).set(auth(friend)).expect(409);
    expect(claim.body.error.code).toBe('transfer_expired');
  });

  it('refuses to share passes, active tickets and more than are ready', async () => {
    const passTicket = (await buy({ product_code: 'WEEK' })).tickets[0] as TicketBody;
    expect((await share(passTicket.id, 1).expect(409)).body.error.code).toBe(
      'ticket_not_shareable',
    );

    const group = await buyGroup(2);
    expect((await share(group[0]!.id, 3).expect(409)).body.error.code).toBe('not_enough_tickets');

    await http()
      .post('/v1/tickets/activate')
      .set(auth(sender))
      .send({ ticket_id: group[0]!.id })
      .expect(200);
    expect((await share(group[0]!.id, 1).expect(409)).body.error.code).toBe('ticket_not_ready');
  });

  it("refuses a rider their own share and other riders' tickets", async () => {
    const group = await buyGroup(1);
    const { code, transfer } = (await share(group[0]!.id, 1).expect(201)).body;
    expect((await http().get(`/v1/transfers/${code}`).set(auth(sender)).expect(200)).body.own).toBe(
      true,
    );
    const own = await http().post(`/v1/transfers/${code}/claim`).set(auth(sender)).expect(409);
    expect(own.body.error.code).toBe('own_transfer');

    await share(group[0]!.id, 1, friend).expect(404);
    await http().delete(`/v1/transfers/${transfer.id}`).set(auth(friend)).expect(404);
  });

  it('answers not found for unknown and malformed codes', async () => {
    await http().get('/v1/transfers/ZZZZZZZ').set(auth(friend)).expect(404);
    await http().post('/v1/transfers/not-a-code/claim').set(auth(friend)).expect(404);
  });

  it('needs a signed-in rider', async () => {
    await http().get('/v1/transfers/ZZZZZZZ').expect(401);
  });
});
