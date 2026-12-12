import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, gt, inArray, isNull } from 'drizzle-orm';

import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { DATABASE, type Database } from '../database/database';
import { tickets, transfers } from '../database/schema';
import { UsersService } from '../users/users.service';
import { claimLink, hashClaimCode, newClaimCode, normalizeClaimCode } from './claim-code';
import { notShared, toDto } from './tickets.service';
import type { TicketDto } from './tickets.dto';
import {
  type ClaimPreviewDto,
  type CreatedTransferDto,
  type TransferDto,
  TransferStatus,
} from './transfers.dto';

export type Transfer = typeof transfers.$inferSelect;

/** A share can be claimed for 24 hours (scope 6.2). */
export const CLAIM_HOURS = 24;
const hour = 3_600_000;

export function transferStatus(
  t: Pick<Transfer, 'claimedAt' | 'revokedAt' | 'expiresAt'>,
  now: Date,
): TransferStatus {
  if (t.claimedAt) return TransferStatus.Claimed;
  if (t.revokedAt) return TransferStatus.Revoked;
  return t.expiresAt > now ? TransferStatus.Pending : TransferStatus.Expired;
}

const notFound = () =>
  new ApiError(HttpStatus.NOT_FOUND, 'transfer_not_found', 'No ticket shared with that code.');

/** Whether Postgres refused a duplicate value. */
function isUniqueViolation(e: unknown): boolean {
  const err = e as { code?: string; cause?: { code?: string } };
  return err.code === '23505' || err.cause?.code === '23505';
}

/**
 * Sharing ready tickets with friends (scope 6.2): create, preview, claim and
 * revoke. Part of the tickets module, which owns `tickets` and `transfers`.
 * While a share is open its tickets are held: the sender can't activate them,
 * and they go back to the sender when it is revoked or runs out.
 */
@Injectable()
export class TransfersService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly clock: Clock,
    private readonly users: UsersService,
  ) {}

  /** Holds `count` ready tickets from the purchase of `ticketId` for a friend. */
  async create(senderId: string, ticketId: string, count: number): Promise<CreatedTransferDto> {
    for (let attempt = 0; ; attempt++) {
      const code = newClaimCode();
      try {
        return await this.createWithCode(senderId, ticketId, count, code);
      } catch (e) {
        // Two shares drew the same code: draw again.
        if (!isUniqueViolation(e) || attempt >= 2) throw e;
      }
    }
  }

  private async createWithCode(
    senderId: string,
    ticketId: string,
    count: number,
    code: string,
  ): Promise<CreatedTransferDto> {
    const now = this.clock.now();
    return this.db.transaction(async (tx) => {
      const [ticket] = await tx
        .select()
        .from(tickets)
        .where(and(eq(tickets.id, ticketId), eq(tickets.ownerId, senderId)));
      if (!ticket) throw new ApiError(HttpStatus.NOT_FOUND, 'ticket_not_found', 'No such ticket.');
      if (ticket.personal) {
        throw new ApiError(
          HttpStatus.CONFLICT,
          'ticket_not_shareable',
          'Week and month passes belong to one rider.',
        );
      }
      const ready = await tx
        .select()
        .from(tickets)
        .where(
          and(
            eq(tickets.orderId, ticket.orderId),
            eq(tickets.ownerId, senderId),
            isNull(tickets.activatedAt),
            gt(tickets.readyUntil, now),
            notShared(now),
          ),
        )
        // The newest go, so the sender keeps the ones they have been holding.
        .orderBy(desc(tickets.id))
        .for('update');
      if (ready.length === 0) {
        throw new ApiError(
          HttpStatus.CONFLICT,
          'ticket_not_ready',
          'Only tickets that are not active yet can be shared.',
        );
      }
      if (count > ready.length) {
        throw new ApiError(
          HttpStatus.CONFLICT,
          'not_enough_tickets',
          `Only ${ready.length} of these tickets are ready to share.`,
        );
      }
      const expiresAt = new Date(now.getTime() + CLAIM_HOURS * hour);
      const [transfer] = await tx
        .insert(transfers)
        .values({
          senderId,
          orderId: ticket.orderId,
          codeHash: hashClaimCode(code),
          productCode: ticket.productCode,
          ticketCount: count,
          createdAt: now,
          expiresAt,
        })
        .returning();
      await tx
        .update(tickets)
        .set({ transferId: transfer!.id, sharedUntil: expiresAt })
        .where(
          inArray(
            tickets.id,
            ready.slice(0, count).map((t) => t.id),
          ),
        );
      return { transfer: toTransferDto(transfer!, now), code, link: claimLink(code) };
    });
  }

  /** The rider's shares still waiting to be claimed, newest first. */
  async listPending(senderId: string): Promise<TransferDto[]> {
    const now = this.clock.now();
    const rows = await this.db
      .select()
      .from(transfers)
      .where(
        and(
          eq(transfers.senderId, senderId),
          isNull(transfers.claimedAt),
          isNull(transfers.revokedAt),
          gt(transfers.expiresAt, now),
        ),
      )
      .orderBy(desc(transfers.createdAt));
    return rows.map((t) => toTransferDto(t, now));
  }

  /** What a friend sees before claiming. Unknown and malformed codes are not found. */
  async preview(riderId: string, input: string): Promise<ClaimPreviewDto> {
    const transfer = await this.byCode(input);
    const now = this.clock.now();
    const [ticket] = await this.db
      .select({ durationMinutes: tickets.durationMinutes })
      .from(tickets)
      .where(eq(tickets.orderId, transfer.orderId))
      .limit(1);
    const sender = await this.users.get(transfer.senderId);
    return {
      product_code: transfer.productCode,
      ticket_count: transfer.ticketCount,
      duration_minutes: ticket?.durationMinutes ?? 0,
      status: transferStatus(transfer, now),
      expires_at: transfer.expiresAt,
      sender_name: firstName(sender?.displayName),
      own: transfer.senderId === riderId,
    };
  }

  /** Moves the shared tickets to the rider. Works once. Answers with the rider's new tickets. */
  async claim(riderId: string, input: string): Promise<TicketDto[]> {
    const code = normalizeClaimCode(input);
    if (!code) throw notFound();
    const now = this.clock.now();
    return this.db.transaction(async (tx) => {
      const [transfer] = await tx
        .select()
        .from(transfers)
        .where(eq(transfers.codeHash, hashClaimCode(code)))
        .for('update');
      if (!transfer) throw notFound();
      if (transfer.senderId === riderId) {
        throw new ApiError(
          HttpStatus.CONFLICT,
          'own_transfer',
          'You shared this ticket. Send the code to a friend.',
        );
      }
      assertPending(transfer, now);
      const moved = await tx
        .update(tickets)
        .set({ ownerId: riderId, transferId: null, sharedUntil: null })
        .where(and(eq(tickets.transferId, transfer.id), gt(tickets.sharedUntil, now)))
        .returning();
      if (moved.length === 0) {
        throw new ApiError(HttpStatus.CONFLICT, 'transfer_expired', 'This share has run out.');
      }
      await tx
        .update(transfers)
        .set({ claimedAt: now, claimedBy: riderId })
        .where(eq(transfers.id, transfer.id));
      return moved.sort((a, b) => (a.id < b.id ? -1 : 1)).map((t) => toDto(t, now));
    });
  }

  /**
   * Takes back a share nobody has claimed: its tickets are the sender's again.
   * Revoking one that is already revoked or has run out changes nothing.
   */
  async revoke(senderId: string, transferId: string): Promise<void> {
    const now = this.clock.now();
    await this.db.transaction(async (tx) => {
      const [transfer] = await tx
        .select()
        .from(transfers)
        .where(and(eq(transfers.id, transferId), eq(transfers.senderId, senderId)))
        .for('update');
      if (!transfer) throw notFound();
      if (transfer.claimedAt) {
        throw new ApiError(
          HttpStatus.CONFLICT,
          'transfer_claimed',
          'A friend has already claimed this ticket.',
        );
      }
      if (!transfer.revokedAt) {
        await tx.update(transfers).set({ revokedAt: now }).where(eq(transfers.id, transfer.id));
      }
      await tx
        .update(tickets)
        .set({ transferId: null, sharedUntil: null })
        .where(and(eq(tickets.transferId, transfer.id), eq(tickets.ownerId, senderId)));
    });
  }

  private async byCode(input: string): Promise<Transfer> {
    const code = normalizeClaimCode(input);
    if (!code) throw notFound();
    const [transfer] = await this.db
      .select()
      .from(transfers)
      .where(eq(transfers.codeHash, hashClaimCode(code)));
    if (!transfer) throw notFound();
    return transfer;
  }
}

function assertPending(transfer: Transfer, now: Date): void {
  switch (transferStatus(transfer, now)) {
    case TransferStatus.Claimed:
      throw new ApiError(
        HttpStatus.CONFLICT,
        'transfer_claimed',
        'Someone has already claimed this ticket.',
      );
    case TransferStatus.Revoked:
      throw new ApiError(
        HttpStatus.CONFLICT,
        'transfer_revoked',
        'Your friend took this ticket back.',
      );
    case TransferStatus.Expired:
      throw new ApiError(HttpStatus.CONFLICT, 'transfer_expired', 'This share has run out.');
    case TransferStatus.Pending:
      return;
  }
}

/** The first word of a display name, for "Maria shared a ticket". */
export function firstName(displayName: string | null | undefined): string | null {
  const first = displayName?.trim().split(/\s+/)[0];
  return first ? first : null;
}

export function toTransferDto(t: Transfer, now: Date): TransferDto {
  return {
    id: t.id,
    order_id: t.orderId,
    product_code: t.productCode,
    ticket_count: t.ticketCount,
    status: transferStatus(t, now),
    created_at: t.createdAt,
    expires_at: t.expiresAt,
  };
}
