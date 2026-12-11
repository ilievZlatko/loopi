import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, gt, isNull, lte, or } from 'drizzle-orm';

import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { DATABASE, type Database } from '../database/database';
import { tickets } from '../database/schema';
import { SigningService } from '../signing/signing.service';
import { UsersService } from '../users/users.service';
import { type CredentialDto, type TicketDto, TicketStatus } from './tickets.dto';

export type Ticket = typeof tickets.$inferSelect;

/** A database or a transaction: issuing tickets runs inside the order's. */
export type Executor = Database | Parameters<Parameters<Database['transaction']>[0]>[0];

const minute = 60_000;
/** Unactivated tickets expire 12 months after purchase (scope 6.1). */
const READY_MONTHS = 12;

/** What a ticket is at a moment: ready, shared, active or expired. */
export function ticketStatus(
  t: Pick<Ticket, 'readyUntil' | 'activatedAt' | 'validUntil' | 'sharedUntil'>,
  now: Date,
): TicketStatus {
  if (t.activatedAt && t.validUntil) {
    return t.validUntil > now ? TicketStatus.Active : TicketStatus.Expired;
  }
  if (t.readyUntil <= now) return TicketStatus.Expired;
  return t.sharedUntil && t.sharedUntil > now ? TicketStatus.Shared : TicketStatus.Ready;
}

/** Not held by a share that is still open: the owner can use it. */
export const notShared = (now: Date) =>
  or(isNull(tickets.sharedUntil), lte(tickets.sharedUntil, now));

/**
 * When the rider's own ride ends: the latest end of a ticket they started for
 * themselves that is still running, or null when none is. Tickets started for
 * a companion don't count.
 */
export function ownRideUntil(
  held: Pick<Ticket, 'forCompanion' | 'validUntil'>[],
  now: Date,
): Date | null {
  let until: Date | null = null;
  for (const t of held) {
    if (t.forCompanion || !t.validUntil || t.validUntil <= now) continue;
    if (!until || t.validUntil > until) until = t.validUntil;
  }
  return until;
}

/**
 * Why a ready ticket can't start now, or null when it can (scope 6.1): one
 * ticket at a time for the rider's own ride; more only for companions, and
 * never a week or month pass, which belongs to the rider.
 */
export function activationRefusal(
  ticket: Pick<Ticket, 'personal'>,
  held: Pick<Ticket, 'forCompanion' | 'validUntil'>[],
  forCompanion: boolean,
  now: Date,
): ApiError | null {
  if (forCompanion) {
    return ticket.personal
      ? new ApiError(
          HttpStatus.UNPROCESSABLE_ENTITY,
          'personal_ticket',
          'Week and month passes are only for the rider who bought them.',
        )
      : null;
  }
  const until = ownRideUntil(held, now);
  return until
    ? new ApiError(
        HttpStatus.CONFLICT,
        'ticket_already_active',
        `Your ticket runs until ${until.toISOString()}. Start another when it ends, or start this one for a companion.`,
      )
    : null;
}

export function readyUntil(now: Date): Date {
  const d = new Date(now);
  d.setUTCMonth(d.getUTCMonth() + READY_MONTHS);
  return d;
}

export interface IssueRequest {
  ownerId: string;
  orderId: string;
  productCode: string;
  durationMinutes: number;
  count: number;
  /** Unless the rider's own ticket is still running: then they wait as ready. */
  activateNow: boolean;
  /** Week and month passes: they belong to the rider who bought them. */
  personal: boolean;
}

/** Owns the `tickets` table: issuing, listing and activating. */
@Injectable()
export class TicketsService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly clock: Clock,
    private readonly users: UsersService,
    private readonly signing: SigningService,
  ) {}

  /** Creates the tickets for a paid order, inside its transaction. */
  async issue(tx: Executor, req: IssueRequest): Promise<Ticket[]> {
    const now = this.clock.now();
    const start =
      req.activateNow && ownRideUntil(await this.lockHeld(tx, req.ownerId), now) === null;
    const rows = Array.from({ length: req.count }, () => ({
      ownerId: req.ownerId,
      orderId: req.orderId,
      productCode: req.productCode,
      durationMinutes: req.durationMinutes,
      personal: req.personal,
      createdAt: now,
      readyUntil: readyUntil(now),
      activatedAt: start ? now : null,
      validUntil: start ? new Date(now.getTime() + req.durationMinutes * minute) : null,
    }));
    return tx.insert(tickets).values(rows).returning();
  }

  async listForOwner(ownerId: string): Promise<TicketDto[]> {
    const rows = await this.db
      .select()
      .from(tickets)
      .where(eq(tickets.ownerId, ownerId))
      .orderBy(desc(tickets.createdAt), desc(tickets.id));
    const now = this.clock.now();
    return rows.map((t) => toDto(t, now));
  }

  async forOrder(tx: Executor, orderId: string): Promise<Ticket[]> {
    return tx.select().from(tickets).where(eq(tickets.orderId, orderId));
  }

  /**
   * Starts a ticket and every other ready ticket the rider holds from the
   * same purchase (scope 6.2). While the rider's own ticket runs, another
   * starts only for a companion (scope 6.1). Activating an active ticket
   * again changes nothing, so a retry is safe.
   */
  async activate(ownerId: string, ticketId: string, forCompanion = false): Promise<TicketDto[]> {
    const now = this.clock.now();
    return this.db.transaction(async (tx) => {
      const held = await this.lockHeld(tx, ownerId);
      const ticket = held.find((t) => t.id === ticketId);
      if (!ticket) throw new ApiError(HttpStatus.NOT_FOUND, 'ticket_not_found', 'No such ticket.');
      const status = ticketStatus(ticket, now);
      if (status === TicketStatus.Expired) {
        throw new ApiError(HttpStatus.CONFLICT, 'ticket_expired', 'This ticket has expired.');
      }
      if (status === TicketStatus.Shared) {
        throw new ApiError(
          HttpStatus.CONFLICT,
          'ticket_shared',
          'This ticket is waiting for a friend to claim it. Revoke the share to use it.',
        );
      }
      if (status === TicketStatus.Ready) {
        const refusal = activationRefusal(ticket, held, forCompanion, now);
        if (refusal) throw refusal;
        await tx
          .update(tickets)
          .set({
            forCompanion,
            activatedAt: now,
            validUntil: new Date(now.getTime() + ticket.durationMinutes * minute),
          })
          .where(
            and(
              eq(tickets.orderId, ticket.orderId),
              eq(tickets.ownerId, ownerId),
              isNull(tickets.activatedAt),
              gt(tickets.readyUntil, now),
              notShared(now),
            ),
          );
      }
      const group = await tx
        .select()
        .from(tickets)
        .where(and(eq(tickets.orderId, ticket.orderId), eq(tickets.ownerId, ownerId)))
        .orderBy(tickets.id);
      return group.map((t) => toDto(t, now));
    });
  }

  /**
   * A signed credential for an active ticket and the rider's phone, covering
   * every ticket the rider holds from the same purchase that started with it.
   * The phone builds its QR from it, offline. Asking again issues a new one,
   * for the phone registered now.
   */
  async credential(ownerId: string, ticketId: string): Promise<CredentialDto> {
    const now = this.clock.now();
    const [ticket] = await this.db
      .select()
      .from(tickets)
      .where(and(eq(tickets.id, ticketId), eq(tickets.ownerId, ownerId)));
    if (!ticket) throw new ApiError(HttpStatus.NOT_FOUND, 'ticket_not_found', 'No such ticket.');
    if (ticketStatus(ticket, now) !== TicketStatus.Active || !ticket.activatedAt) {
      throw new ApiError(HttpStatus.CONFLICT, 'ticket_not_active', 'Activate the ticket first.');
    }
    const devicePublicKey = await this.users.devicePublicKey(ownerId);
    if (!devicePublicKey) {
      throw new ApiError(HttpStatus.CONFLICT, 'no_device', 'Register this phone first.');
    }
    const group = await this.db
      .select()
      .from(tickets)
      .where(
        and(
          eq(tickets.orderId, ticket.orderId),
          eq(tickets.ownerId, ownerId),
          eq(tickets.activatedAt, ticket.activatedAt),
        ),
      )
      .orderBy(tickets.id)
      .limit(8);
    const validFrom = ticket.activatedAt;
    const validUntil = ticket.validUntil!;
    const ticketIds = group.map((t) => t.id);
    const credential = this.signing.signCredential({
      ticketIds,
      productCode: ticket.productCode,
      validFrom: Math.floor(validFrom.getTime() / 1000),
      validUntil: Math.floor(validUntil.getTime() / 1000),
      devicePublicKey: Buffer.from(devicePublicKey, 'base64url'),
    });
    return {
      credential,
      ticket_ids: ticketIds,
      product_code: ticket.productCode,
      valid_from: validFrom,
      valid_until: validUntil,
      server_time: now,
    };
  }

  /**
   * The rider's tickets, locked until the transaction ends, so two
   * activations or purchases at once can't both see no ticket running.
   */
  private async lockHeld(tx: Executor, ownerId: string): Promise<Ticket[]> {
    return tx.select().from(tickets).where(eq(tickets.ownerId, ownerId)).for('update');
  }
}

export function toDto(t: Ticket, now: Date): TicketDto {
  return {
    id: t.id,
    order_id: t.orderId,
    product_code: t.productCode,
    duration_minutes: t.durationMinutes,
    status: ticketStatus(t, now),
    created_at: t.createdAt,
    ready_until: t.readyUntil,
    activated_at: t.activatedAt,
    valid_until: t.validUntil,
    for_companion: t.forCompanion,
    shared_until: ticketStatus(t, now) === TicketStatus.Shared ? t.sharedUntil : null,
  };
}
