import { randomBytes } from 'node:crypto';

import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { asc } from 'drizzle-orm';

import { Clock } from '../common/clock';
import { CONFIG, type Config } from '../common/config';
import { DATABASE, type Database } from '../database/database';
import { signingKeys } from '../database/schema';
import {
  type Credential,
  keyIdOf,
  privateKeyFromSeed,
  rawPublicKey,
  signCredential,
} from './ticket-qr';

export interface PublicSigningKey {
  keyId: string;
  /** 32 bytes, base64url. */
  publicKey: string;
  createdAt: Date;
}

/**
 * Owns the `signing_keys` table and the server's ticket signing key, from
 * `LOOPI_TICKET_SIGNING_KEY`. Without it a random key is used, so tickets
 * activated before a restart need a new credential; their old one still
 * verifies, since every public key stays listed.
 */
@Injectable()
export class SigningService implements OnModuleInit {
  private readonly privateKey;
  readonly keyId: string;
  private readonly publicKey: string;

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(CONFIG) config: Config,
    private readonly clock: Clock,
  ) {
    let seed: Buffer;
    if (config.LOOPI_TICKET_SIGNING_KEY) {
      seed = Buffer.from(config.LOOPI_TICKET_SIGNING_KEY, 'base64url');
    } else {
      new Logger('Signing').warn(
        'LOOPI_TICKET_SIGNING_KEY is not set: using a random ticket signing key until the API restarts.',
      );
      seed = randomBytes(32);
    }
    this.privateKey = privateKeyFromSeed(seed);
    const raw = rawPublicKey(this.privateKey);
    this.keyId = keyIdOf(raw);
    this.publicKey = raw.toString('base64url');
  }

  /** Lists the key, so checkers can find it. */
  async onModuleInit(): Promise<void> {
    await this.db
      .insert(signingKeys)
      .values({ keyId: this.keyId, publicKey: this.publicKey, createdAt: this.clock.now() })
      .onConflictDoNothing();
  }

  /** Signs a ticket credential with the current key: the credential and its signature, base64url. */
  signCredential(credential: Omit<Credential, 'keyId'>): string {
    return signCredential({ ...credential, keyId: this.keyId }, this.privateKey);
  }

  /** Every key that has signed credentials, oldest first. */
  async publicKeys(): Promise<PublicSigningKey[]> {
    return this.db.select().from(signingKeys).orderBy(asc(signingKeys.createdAt));
  }
}
