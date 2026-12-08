export class TicketKeyDto {
  /** The first 8 bytes of the SHA-256 of the public key, hex. Credentials name their key by it. */
  key_id: string;
  /** Ed25519, 32 bytes, base64url. */
  public_key: string;
  created_at: Date;
}

export class TicketKeysDto {
  /** Every key that has signed ticket credentials, oldest first. */
  keys: TicketKeyDto[];
}
