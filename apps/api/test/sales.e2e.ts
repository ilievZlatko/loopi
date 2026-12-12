import { eq } from 'drizzle-orm';
import request from 'supertest';

import { ApiError } from '../src/common/api-error';
import { DATABASE, type Database } from '../src/database/database';
import { ticketProducts } from '../src/database/schema';
import { PaymentMethod, type ChargeResult } from '../src/sales/payments';
import type { CreateOrderDto } from '../src/sales/sales.dto';
import { SalesService } from '../src/sales/sales.service';

import { createTestApp, describeWithDatabase, type TestApp } from './test-app';

/**
 * The sales module on its own: prices, order totals, idempotency and the
 * order history, called on the service. `tickets.e2e.ts` covers the same
 * purchase over HTTP.
 */
describeWithDatabase('sales', () => {
  let t: TestApp;
  let sales: SalesService;
  let db: Database;
  let rider: string;
  let friend: string;
  let n = 0;
  const key = () => `sales-key-${++n}-abcdef`;
  const order = (input: Partial<CreateOrderDto> = {}): CreateOrderDto => ({
    product_code: 'M30',
    riders: 1,
    activate_now: false,
    payment_method: PaymentMethod.TestCard,
    ...input,
  });
  const http = () => request(t.app.getHttpServer());
  const register = async (email: string) => {
    const { access_token } = (
      await http().post('/v1/auth/register').send({ email, password: 'correct horse' }).expect(201)
    ).body as { access_token: string };
    const me = await http().get('/v1/me').set('Authorization', `Bearer ${access_token}`);
    return (me.body as { id: string }).id;
  };
  const setPrice = (code: string, priceCents: number) =>
    db.update(ticketProducts).set({ priceCents }).where(eq(ticketProducts.code, code));
  const refusal = async (promise: Promise<unknown>) => {
    const error: unknown = await promise.then(
      () => null,
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(ApiError);
    return (error as ApiError).getResponse() as { error: { code: string } };
  };

  beforeAll(async () => {
    t = await createTestApp();
    sales = t.app.get(SalesService);
    db = t.app.get<Database>(DATABASE);
    rider = await register('sales-rider@example.com');
    friend = await register('sales-friend@example.com');
  });
  afterAll(() => t.close());
  afterEach(async () => {
    await db.update(ticketProducts).set({ active: true });
    await setPrice('M30', 80);
  });

  it('charges the unit price times the riders, and keeps that price on the order', async () => {
    const charges = t.payments.charges.length;
    const created = await sales.createOrder(rider, order({ riders: 4 }), key());
    expect(created).toMatchObject({ unit_price_cents: 80, total_cents: 320, riders: 4 });
    expect(created.tickets).toHaveLength(4);
    expect(t.payments.charges.slice(charges)).toEqual([
      { amountCents: 320, method: PaymentMethod.TestCard, orderId: created.id },
    ]);

    await setPrice('M30', 95);
    const history = await sales.ordersFor(rider);
    expect(history.find((o) => o.id === created.id)).toMatchObject({ total_cents: 320 });
  });

  it('sells at a price changed in the database, and keeps it on the next start-up', async () => {
    await setPrice('M30', 95);
    await sales.onModuleInit();
    expect((await sales.products()).find((p) => p.code === 'M30')?.price_cents).toBe(95);
    const created = await sales.createOrder(rider, order({ riders: 2 }), key());
    expect(created).toMatchObject({ unit_price_cents: 95, total_cents: 190 });
  });

  it('hides a ticket type taken off sale, and refuses to sell it', async () => {
    await db.update(ticketProducts).set({ active: false }).where(eq(ticketProducts.code, 'HALF'));
    expect((await sales.products()).map((p) => p.code)).not.toContain('HALF');
    const { error } = await refusal(
      sales.createOrder(rider, order({ product_code: 'HALF' }), key()),
    );
    expect(error.code).toBe('product_not_found');
  });

  it('answers a retry that arrives while the first try is still paying', async () => {
    let pay!: (result: ChargeResult) => void;
    const charge = jest
      .spyOn(t.payments, 'charge')
      .mockImplementationOnce(() => new Promise((resolve) => (pay = resolve)));
    const k = key();
    const first = sales.createOrder(rider, order(), k);
    await new Promise((resolve) => setTimeout(resolve, 50));

    const { error } = await refusal(sales.createOrder(rider, order(), k));
    expect(error.code).toBe('order_in_progress');

    pay({ status: 'paid', reference: 'held', label: 'Test card ·· 4242' });
    const paid = await first;
    expect((await sales.createOrder(rider, order(), k)).id).toBe(paid.id);
    expect(charge).toHaveBeenCalledTimes(1);
    charge.mockRestore();
  });

  it('never charges a declined order again on a retry with the same key', async () => {
    const k = key();
    const declined = order({ payment_method: PaymentMethod.TestCardDeclined });
    expect((await refusal(sales.createOrder(rider, declined, k))).error.code).toBe(
      'payment_declined',
    );
    const charges = t.payments.charges.length;
    expect((await refusal(sales.createOrder(rider, declined, k))).error.code).toBe(
      'payment_declined',
    );
    expect(t.payments.charges.length).toBe(charges);
  });

  it('lets two riders use the same key without mixing up their orders', async () => {
    const k = key();
    const mine = await sales.createOrder(rider, order(), k);
    const theirs = await sales.createOrder(friend, order({ product_code: 'H1' }), k);
    expect(theirs.id).not.toBe(mine.id);
    expect(theirs.product_code).toBe('H1');
  });

  it('lists only paid orders, newest first, for that rider alone', async () => {
    t.clock.advance(60_000);
    const later = await sales.createOrder(friend, order({ product_code: 'DAY' }), key());
    await refusal(
      sales.createOrder(friend, order({ payment_method: PaymentMethod.TestCardDeclined }), key()),
    );

    const history = await sales.ordersFor(friend);
    expect(history[0]?.id).toBe(later.id);
    expect(history.every((o) => o.payment_label !== '')).toBe(true);
    const times = history.map((o) => new Date(o.created_at).getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));

    const riderIds = new Set((await sales.ordersFor(rider)).map((o) => o.id));
    expect(history.some((o) => riderIds.has(o.id))).toBe(false);
  });

  it('numbers each order for its receipt', async () => {
    const created = await sales.createOrder(rider, order(), key());
    expect(created.number).toMatch(/^LP-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect((await sales.ordersFor(rider)).find((o) => o.id === created.id)?.number).toBe(
      created.number,
    );
  });

  it('emails a receipt for the rider’s own paid order, and nobody else’s', async () => {
    const created = await sales.createOrder(rider, order({ product_code: 'H1', riders: 3 }), key());
    const sent = t.mailer.sent.length;
    await sales.emailReceipt(rider, created.id);
    const mail = t.mailer.sent[sent]!;
    expect(mail.to).toBe('sales-rider@example.com');
    expect(mail.subject).toContain(created.number);
    expect(mail.text).toContain('Total: €3.60');

    expect((await refusal(sales.emailReceipt(friend, created.id))).error.code).toBe(
      'order_not_found',
    );
    expect(t.mailer.sent.length).toBe(sent + 1);
  });

  it('lists the test cards with the first as default, and remembers a new default', async () => {
    const before = await sales.paymentMethods(friend);
    expect(before.map((m) => [m.method, m.default])).toEqual([
      [PaymentMethod.TestCard, true],
      [PaymentMethod.TestCardDeclined, false],
    ]);
    const after = await sales.setDefaultPaymentMethod(friend, PaymentMethod.TestCardDeclined);
    expect(after.filter((m) => m.default).map((m) => m.method)).toEqual([
      PaymentMethod.TestCardDeclined,
    ]);
    expect((await sales.paymentMethods(rider)).find((m) => m.default)?.method).toBe(
      PaymentMethod.TestCard,
    );
  });

  it('serves receipts and payment methods over HTTP, signed in only', async () => {
    const { access_token } = (
      await http()
        .post('/v1/auth/login')
        .send({ email: 'sales-rider@example.com', password: 'correct horse' })
        .expect(200)
    ).body as { access_token: string };
    const auth = { Authorization: `Bearer ${access_token}` };
    const created = await sales.createOrder(rider, order(), key());

    await http().post(`/v1/orders/${created.id}/receipt`).set(auth).expect(204);
    await http().post('/v1/orders/not-a-uuid/receipt').set(auth).expect(400);
    await http().post(`/v1/orders/${created.id}/receipt`).expect(401);

    const methods = await http().get('/v1/payment-methods').set(auth).expect(200);
    expect(methods.body.methods[0]).toMatchObject({ method: 'test_card', last4: '4242' });
    await http()
      .put('/v1/payment-methods/default')
      .set(auth)
      .send({ method: 'test_card_declined' })
      .expect(200);
    await http().put('/v1/payment-methods/default').set(auth).send({ method: 'cash' }).expect(400);
    await http().get('/v1/payment-methods').expect(401);
  });
});
