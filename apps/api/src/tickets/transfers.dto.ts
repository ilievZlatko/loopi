import { IsInt, IsUUID, Max, Min } from 'class-validator';

export enum TransferStatus {
  /** A friend can still claim it. */
  Pending = 'pending',
  Claimed = 'claimed',
  /** The sender took the tickets back. */
  Revoked = 'revoked',
  /** Nobody claimed it within 24 hours; the tickets went back to the sender. */
  Expired = 'expired',
}

export class CreateTransferDto {
  /** A ready ticket of the purchase to share from. */
  @IsUUID()
  ticket_id: string;

  /**
   * How many of the purchase's ready tickets to share, one per rider.
   * @example 1
   */
  @IsInt()
  @Min(1)
  @Max(8)
  count: number;
}

/** Tickets a rider shared, as the sender sees them. */
export class TransferDto {
  id: string;
  /** The sender's purchase the tickets came from. */
  order_id: string;
  /** @example H1 */
  product_code: string;
  ticket_count: number;
  status: TransferStatus;
  created_at: Date;
  /** A friend can claim it until then. */
  expires_at: Date;
}

export class TransfersDto {
  /** The rider's shares still waiting to be claimed, newest first. */
  transfers: TransferDto[];
}

export class CreatedTransferDto {
  transfer: TransferDto;
  /**
   * The claim code, shown once: only its hash is kept.
   * @example K7M2QXR
   */
  code: string;
  /**
   * What the claim QR holds and the share sheet sends.
   * @example loopi://claim/K7M2QXR
   */
  link: string;
}

/** What a friend sees before claiming (screen 23). */
export class ClaimPreviewDto {
  /** @example H1 */
  product_code: string;
  ticket_count: number;
  duration_minutes: number;
  status: TransferStatus;
  /** Claim before then. */
  expires_at: Date;
  /**
   * The sender's first name, when they gave one.
   * @example Maria
   */
  sender_name: string | null;
  /** Whether the rider asking is the one who shared it. */
  own: boolean;
}
