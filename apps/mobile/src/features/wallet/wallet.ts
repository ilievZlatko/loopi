import type { SecureStorage } from '@/core/session/storage';

import {
  buildFrame,
  devicePublicKey,
  frameTimeAt,
  fromBase64Url,
  readCredential,
  toBase64Url,
} from './qr';

const deviceKeyItem = 'loopi.deviceKey';
const registeredItem = 'loopi.deviceRegistered';
const credentialsItem = 'loopi.credentials';

/** A credential kept on the phone, so the ticket shows and scans with no connection. */
export interface StoredCredential {
  /** The rider it was issued to; another rider signing in on this phone doesn't see it. */
  userId: string;
  /** As the server signed it, base64url. */
  signed: string;
  ticketIds: string[];
  productCode: string;
  /** Unix milliseconds. */
  validFrom: number;
  validUntil: number;
  /** The server's clock minus the phone's when it was issued, so frames carry the right time. */
  serverOffsetMs: number;
}

/** What `GET /tickets/{id}/credential` answers, as far as the wallet needs it. */
export interface IssuedCredential {
  credential: string;
  server_time: string;
}

/**
 * The phone's side of ticket credentials: its Ed25519 key (made once, kept
 * in the Keychain or Keystore, never sent anywhere), the credentials the
 * server signed for it, and the QR frames built from them.
 */
export class Wallet {
  private secret?: Uint8Array;

  constructor(
    private readonly storage: SecureStorage,
    private readonly randomBytes: (count: number) => Uint8Array,
    private readonly now: () => number = Date.now,
  ) {}

  /** The phone's secret key, made on first use. */
  async secretKey(): Promise<Uint8Array> {
    if (this.secret) return this.secret;
    const stored = await this.storage.get(deviceKeyItem);
    if (stored) {
      this.secret = fromBase64Url(stored);
    } else {
      this.secret = this.randomBytes(32);
      await this.storage.set(deviceKeyItem, toBase64Url(this.secret));
    }
    return this.secret;
  }

  async publicKey(): Promise<string> {
    return devicePublicKey(await this.secretKey());
  }

  /**
   * Sends the phone's key to the API once per rider, so credentials can be
   * issued to it. `register` calls `PUT /me/device`.
   */
  async ensureRegistered(userId: string, register: (publicKey: string) => Promise<void>) {
    const publicKey = await this.publicKey();
    const marker = `${userId}:${publicKey}`;
    if ((await this.storage.get(registeredItem)) === marker) return;
    await register(publicKey);
    await this.storage.set(registeredItem, marker);
  }

  /** Forgets that the key was sent, e.g. when the API says the phone isn't registered. */
  async forgetRegistration(): Promise<void> {
    await this.storage.delete(registeredItem);
  }

  /** Every stored credential still running, for any rider. Ones that ran out are dropped. */
  async all(): Promise<StoredCredential[]> {
    let list: StoredCredential[];
    try {
      const raw = await this.storage.get(credentialsItem);
      list = raw ? (JSON.parse(raw) as StoredCredential[]) : [];
    } catch {
      list = [];
    }
    const now = this.now();
    const running = list.filter((c) => c.validUntil > now);
    if (running.length !== list.length) await this.write(running);
    return running;
  }

  /** Keeps a credential the server issued, replacing an older one for the same tickets. */
  async save(userId: string, issued: IssuedCredential): Promise<StoredCredential> {
    const c = readCredential(issued.credential);
    const stored: StoredCredential = {
      userId,
      signed: issued.credential,
      ticketIds: c.ticketIds,
      productCode: c.productCode,
      validFrom: c.validFrom * 1000,
      validUntil: c.validUntil * 1000,
      serverOffsetMs: Date.parse(issued.server_time) - this.now(),
    };
    const others = (await this.all()).filter(
      (x) => !x.ticketIds.some((id) => stored.ticketIds.includes(id)),
    );
    await this.write([...others, stored]);
    return stored;
  }

  /** Drops every credential, e.g. on sign-out. The phone key stays. */
  async clear(): Promise<void> {
    await this.storage.delete(credentialsItem);
    await this.storage.delete(registeredItem);
  }

  /** The QR text to show now for a credential. It changes every 30 seconds. */
  async frame(c: StoredCredential): Promise<string> {
    const serverNow = Math.floor((this.now() + c.serverOffsetMs) / 1000);
    return buildFrame(c.signed, await this.secretKey(), frameTimeAt(serverNow));
  }

  private write(list: StoredCredential[]): Promise<void> {
    return this.storage.set(credentialsItem, JSON.stringify(list));
  }
}

/** The rider's running credentials, ending soonest first. */
export function runningFor(list: StoredCredential[], userId: string, now: number) {
  return list
    .filter((c) => c.userId === userId && c.validFrom <= now + 60_000 && c.validUntil > now)
    .sort((a, b) => a.validUntil - b.validUntil);
}

/** Active tickets that have no credential on the phone yet. */
export function missingCredentials(active: { id: string }[], stored: StoredCredential[]): string[] {
  const covered = new Set(stored.flatMap((c) => c.ticketIds));
  return active.filter((t) => !covered.has(t.id)).map((t) => t.id);
}
