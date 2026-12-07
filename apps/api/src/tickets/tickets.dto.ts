import { IsUUID } from 'class-validator';

export enum TicketStatus {
  /** Bought and not activated yet. */
  Ready = 'ready',
  /** Activated and still running. */
  Active = 'active',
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
}

export class TicketsDto {
  /** Newest first. */
  tickets: TicketDto[];
}

export class ActivateTicketDto {
  /** A ticket of the group to activate: every ready ticket the rider holds in it starts. */
  @IsUUID()
  ticket_id: string;
}
