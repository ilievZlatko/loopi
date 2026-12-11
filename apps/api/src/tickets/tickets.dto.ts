import { IsBoolean, IsOptional, IsUUID } from 'class-validator';

export enum TicketStatus {
  /** Bought and not activated yet. */
  Ready = 'ready',
  /** Activated and still running. */
  Active = 'active',
  /** Shared with a friend, waiting to be claimed; back to ready if it isn't. */
  Shared = 'shared',
  /** Ran out, or was never activated within 12 months. */
  Expired = 'expired',
}

export class TicketDto {
  id: string;
  /** The order that bought it. Tickets bought together share it. */
  order_id: string;
  /** @example M30 */
  product_code: string;
  duration_minutes: number;
  status: TicketStatus;
  created_at: Date;
  /** A ticket not activated by then expires. */
  ready_until: Date;
  activated_at: Date | null;
  /** When an active ticket runs out. */
  valid_until: Date | null;
  /** Started for someone riding with the rider, not for the rider's own ride. */
  for_companion: boolean;
  /** A shared ticket comes back to its owner then, unless a friend claims it first. */
  shared_until: Date | null;
}

export class TicketsDto {
  /** Newest first. */
  tickets: TicketDto[];
}

export class ActivateTicketDto {
  /** A ticket of the group to activate: every ready ticket the rider holds in it starts. */
  @IsUUID()
  ticket_id: string;

  /**
   * Start it for someone riding with you. While your own ticket runs, only
   * this way can another start. Not for week or month passes.
   */
  @IsOptional()
  @IsBoolean()
  for_companion?: boolean;
}

export class CredentialDto {
  /**
   * The signed credential, base64url: what the phone keeps and builds its QR
   * frames from, offline (docs/ticket-qr.md).
   */
  credential: string;
  /** The tickets it covers, one per rider. */
  ticket_ids: string[];
  /** @example M30 */
  product_code: string;
  valid_from: Date;
  valid_until: Date;
  /** The server's clock, so the phone can correct its own when it builds frames. */
  server_time: Date;
}
