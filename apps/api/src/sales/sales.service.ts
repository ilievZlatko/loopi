import { HttpStatus, Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { and, asc, desc, eq } from 'drizzle-orm';

import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { DATABASE, type Database } from '../database/database';
import { orders, ticketProducts } from '../database/schema';
import { TicketsService, toDto as ticketDto } from '../tickets/tickets.service';
import { PaymentProvider } from './payments';
import type { CreateOrderDto, CreatedOrderDto, OrderDto, ProductDto } from './sales.dto';

type Product = typeof ticketProducts.$inferSelect;
type Order = typeof orders.$inferSelect;

/**
 * The ticket types with placeholder prices (project-scope.md, section 6.1),
 * added at start-up when missing. A price changed in the database stays.
 */
export const PRODUCT_SEED: (typeof ticketProducts.$inferInsert)[] = [
  {
    code: 'M30',
    durationMinutes: 30,
    priceCents: 80,
    groupAllowed: true,
    shareable: true,
    sortOrder: 1,
  },
  {
    code: 'H1',
    durationMinutes: 60,
    priceCents: 120,
    groupAllowed: true,
    shareable: true,
    sortOrder: 2,
  },
  {
    code: 'HALF',
    durationMinutes: 360,
    priceCents: 200,
    groupAllowed: true,
    shareable: true,
    sortOrder: 3,
  },
  {
    code: 'DAY',
    durationMinutes: 1440,
    priceCents: 300,
    groupAllowed: true,
    shareable: true,
    sortOrder: 4,
  },
  {
    code: 'WEEK',
    durationMinutes: 10080,
    priceCents: 1000,
    groupAllowed: false,
    shareable: false,
    sortOrder: 5,
  },
  {
    code: 'MONTH',
    durationMinutes: 43200,
    priceCents: 2800,
    groupAllowed: false,
    shareable: false,
    sortOrder: 6,
  },
];

/** Owns `ticket_products` and `orders`: the shop, purchases and payments. */
@Injectable()
export class SalesService implements OnModuleInit {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly clock: Clock,
    private readonly payments: PaymentProvider,
    private readonly tickets: TicketsService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.db.insert(ticketProducts).values(PRODUCT_SEED).onConflictDoNothing();
  }

  async products(): Promise<ProductDto[]> {
    const rows = await this.db
      .select()
      .from(ticketProducts)
      .where(eq(ticketProducts.active, true))
      .orderBy(asc(ticketProducts.sortOrder));
    return rows.map(productDto);
  }

  /**
   * Buys tickets. The idempotency key makes a double tap or a retry return
   * the first answer instead of paying twice; a declined payment needs a new
   * key to try again.
   */
  async createOrder(userId: string, input: CreateOrderDto, key: string): Promise<CreatedOrderDto> {
    const [product] = await this.db
      .select()
      .from(ticketProducts)
      .where(and(eq(ticketProducts.code, input.product_code), eq(ticketProducts.active, true)));
    if (!product) {
      throw new ApiError(HttpStatus.NOT_FOUND, 'product_not_found', 'No such ticket type.');
    }
    if (!product.groupAllowed && input.riders > 1) {
      throw new ApiError(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'personal_ticket',
        'Week and month passes are for one rider.',
      );
    }

    const [order] = await this.db
      .insert(orders)
      .values({
        userId,
        productCode: product.code,
        riders: input.riders,
        unitPriceCents: product.priceCents,
        totalCents: product.priceCents * input.riders,
        activateNow: input.activate_now,
        status: 'pending',
        idempotencyKey: key,
        paymentProvider: this.payments.name,
        createdAt: this.clock.now(),
      })
      .onConflictDoNothing({ target: [orders.userId, orders.idempotencyKey] })
      .returning();
    if (!order) return this.replay(userId, key, input);

    const charge = await this.payments.charge({
      amountCents: order.totalCents,
      method: input.payment_method,
      orderId: order.id,
    });
    if (charge.status === 'declined') {
      await this.db.update(orders).set({ status: 'declined' }).where(eq(orders.id, order.id));
      throw declined();
    }

    return this.db.transaction(async (tx) => {
      const [paid] = await tx
        .update(orders)
        .set({
          status: 'paid',
          paymentReference: charge.reference,
          paymentLabel: charge.label,
          paidAt: this.clock.now(),
        })
        .where(eq(orders.id, order.id))
        .returning();
      const issued = await this.tickets.issue(tx, {
        ownerId: userId,
        orderId: order.id,
        productCode: product.code,
        durationMinutes: product.durationMinutes,
        count: order.riders,
        activateNow: order.activateNow,
        personal: !product.groupAllowed,
      });
      const now = this.clock.now();
      return { ...orderDto(paid!), tickets: issued.map((t) => ticketDto(t, now)) };
    });
  }

  async ordersFor(userId: string): Promise<OrderDto[]> {
    const rows = await this.db
      .select()
      .from(orders)
      .where(and(eq(orders.userId, userId), eq(orders.status, 'paid')))
      .orderBy(desc(orders.createdAt), desc(orders.id));
    return rows.map(orderDto);
  }

  /** The answer to a key already used: the same order, or the same refusal. */
  private async replay(
    userId: string,
    key: string,
    input: CreateOrderDto,
  ): Promise<CreatedOrderDto> {
    const [order] = await this.db
      .select()
      .from(orders)
      .where(and(eq(orders.userId, userId), eq(orders.idempotencyKey, key)));
    if (!order) throw new Error('order vanished after an idempotency conflict');
    const same =
      order.productCode === input.product_code &&
      order.riders === input.riders &&
      order.activateNow === input.activate_now;
    if (!same) {
      throw new ApiError(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'idempotency_key_reused',
        'This Idempotency-Key was used for a different order.',
      );
    }
    if (order.status === 'declined') throw declined();
    if (order.status === 'pending') {
      throw new ApiError(
        HttpStatus.CONFLICT,
        'order_in_progress',
        'This order is still being paid. Try again in a moment.',
      );
    }
    const now = this.clock.now();
    const issued = await this.tickets.forOrder(this.db, order.id);
    return { ...orderDto(order), tickets: issued.map((t) => ticketDto(t, now)) };
  }
}

function declined() {
  return new ApiError(
    HttpStatus.PAYMENT_REQUIRED,
    'payment_declined',
    'The payment was declined. Nothing was charged.',
  );
}

function productDto(p: Product): ProductDto {
  return {
    code: p.code,
    duration_minutes: p.durationMinutes,
    price_cents: p.priceCents,
    group: p.groupAllowed,
    shareable: p.shareable,
  };
}

function orderDto(o: Order): OrderDto {
  return {
    id: o.id,
    product_code: o.productCode,
    riders: o.riders,
    unit_price_cents: o.unitPriceCents,
    total_cents: o.totalCents,
    activate_now: o.activateNow,
    payment_label: o.paymentLabel ?? '',
    created_at: o.createdAt,
    paid_at: o.paidAt ?? o.createdAt,
  };
}
