import { createHash, createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';

/**
 * The offline ticket QR (docs/ticket-qr.md). The server signs a credential
 * when a ticket is activated; the phone shows a frame every 30 seconds: the
 * credential, the time and its own signature. A checker needs only the
 * server's public keys. The test vectors in docs/ticket-qr-vectors.json keep
 * this and the app's copy (apps/mobile/src/features/wallet/qr.ts) in step.
 */

export const QR_VERSION = 1;
export const FRAME_PREFIX = 'LP1:';
/** A frame older than this is refused, so a screenshot soon stops working. */
export const MAX_FRAME_AGE_S = 45;
const CREDENTIAL_CONTEXT = Buffer.from('loopi-credential-v1');
const FRAME_CONTEXT = Buffer.from('loopi-frame-v1');
const SIGNATURE_BYTES = 64;
const KEY_BYTES = 32;
const MAX_TICKETS = 8;

export interface Credential {
  /** The signing key: the first 8 bytes of the SHA-256 of its public key, hex. */
  keyId: string;
  /** The tickets it covers, one per rider. */
  ticketIds: string[];
  productCode: string;
  /** Unix seconds. */
  validFrom: number;
  validUntil: number;
  /** The phone's Ed25519 public key, 32 bytes. */
  devicePublicKey: Buffer;
}

export type FrameRejection =
  | 'bad_format'
  | 'unknown_key'
  | 'bad_server_signature'
  | 'bad_device_signature'
  | 'stale_frame'
  | 'future_frame'
  | 'not_yet_valid'
  | 'expired';

export type FrameCheck =
  | { ok: true; credential: Credential; frameTime: number; shortCode: string }
  | { ok: false; reason: FrameRejection; credential?: Credential };

// ── keys ────────────────────────────────────────────────────────────────────

const pkcs8Prefix = Buffer.from('302e020100300506032b657004220420', 'hex');
const spkiPrefix = Buffer.from('302a300506032b6570032100', 'hex');

/** An Ed25519 private key from its 32-byte seed. */
export function privateKeyFromSeed(seed: Buffer) {
  if (seed.length !== KEY_BYTES) throw new Error('an Ed25519 seed is 32 bytes');
  return createPrivateKey({
    key: Buffer.concat([pkcs8Prefix, seed]),
    format: 'der',
    type: 'pkcs8',
  });
}

export function publicKeyFromRaw(raw: Buffer) {
  return createPublicKey({ key: Buffer.concat([spkiPrefix, raw]), format: 'der', type: 'spki' });
}

/** The raw 32-byte public key of a private key. */
export function rawPublicKey(privateKey: ReturnType<typeof createPrivateKey>): Buffer {
  return createPublicKey(privateKey).export({ format: 'der', type: 'spki' }).subarray(-KEY_BYTES);
}

export function keyIdOf(rawPublic: Buffer): string {
  return createHash('sha256').update(rawPublic).digest().subarray(0, 8).toString('hex');
}

// ── credential ──────────────────────────────────────────────────────────────

function uuidBytes(id: string): Buffer {
  const hex = id.replace(/-/g, '');
  if (!/^[0-9a-f]{32}$/i.test(hex)) throw new Error(`not a UUID: ${id}`);
  return Buffer.from(hex, 'hex');
}

function uuidString(b: Buffer): string {
  const h = b.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** The credential's bytes, as the server signs them. */
export function encodeCredential(c: Credential): Buffer {
  if (c.ticketIds.length < 1 || c.ticketIds.length > MAX_TICKETS) {
    throw new Error('a credential covers 1 to 8 tickets');
  }
  const code = Buffer.from(c.productCode, 'ascii');
  if (code.length < 1 || code.length > 16) throw new Error('product code is 1 to 16 characters');
  const times = Buffer.alloc(8);
  times.writeUInt32BE(c.validFrom, 0);
  times.writeUInt32BE(c.validUntil, 4);
  return Buffer.concat([
    Buffer.from([QR_VERSION]),
    Buffer.from(c.keyId, 'hex'),
    Buffer.from([c.ticketIds.length]),
    ...c.ticketIds.map(uuidBytes),
    Buffer.from([code.length]),
    code,
    times,
    c.devicePublicKey,
  ]);
}

/** Reads a credential from the start of `b`; answers it and its length, or null. */
export function decodeCredential(b: Buffer): { credential: Credential; length: number } | null {
  let at = 0;
  const take = (n: number) => {
    if (at + n > b.length) throw new RangeError('short');
    const part = b.subarray(at, at + n);
    at += n;
    return part;
  };
  try {
    if (take(1)[0] !== QR_VERSION) return null;
    const keyId = take(8).toString('hex');
    const count = take(1)[0]!;
    if (count < 1 || count > MAX_TICKETS) return null;
    const ticketIds = Array.from({ length: count }, () => uuidString(take(16)));
    const productCode = take(take(1)[0]!).toString('ascii');
    const times = take(8);
    const devicePublicKey = Buffer.from(take(KEY_BYTES));
    return {
      credential: {
        keyId,
        ticketIds,
        productCode,
        validFrom: times.readUInt32BE(0),
        validUntil: times.readUInt32BE(4),
        devicePublicKey,
      },
      length: at,
    };
  } catch {
    return null;
  }
}

/** The credential and the server's signature over it: what the app keeps, base64url. */
export function signCredential(
  c: Credential,
  serverKey: ReturnType<typeof createPrivateKey>,
): string {
  const bytes = encodeCredential(c);
  const signature = sign(null, Buffer.concat([CREDENTIAL_CONTEXT, bytes]), serverKey);
  return Buffer.concat([bytes, signature]).toString('base64url');
}

/** A short code to read out, from the signed credential: 6 Crockford base32 characters. */
export function shortCode(signedCredential: Buffer): string {
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const digest = createHash('sha256').update(signedCredential).digest();
  let bits = digest.readUInt32BE(0);
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += alphabet[(bits >>> 27) & 31];
    bits = (bits << 5) >>> 0;
  }
  return code;
}

// ── frame ───────────────────────────────────────────────────────────────────

/** A frame, as the phone builds it (the app has its own copy; this one is for tests and tools). */
export function buildFrame(
  signedCredential: string,
  deviceKey: ReturnType<typeof createPrivateKey>,
  frameTime: number,
): string {
  const signed = Buffer.from(signedCredential, 'base64url');
  const time = Buffer.alloc(4);
  time.writeUInt32BE(frameTime);
  const signature = sign(null, Buffer.concat([FRAME_CONTEXT, signed, time]), deviceKey);
  return FRAME_PREFIX + Buffer.concat([signed, time, signature]).toString('base64url');
}

/**
 * Checks a frame offline: the server's signature with its cached public
 * keys, the phone's signature, the frame's age and the ticket's validity.
 */
export function checkFrame(
  frame: string,
  serverKeys: ReadonlyMap<string, Buffer>,
  nowSeconds: number,
): FrameCheck {
  if (!frame.startsWith(FRAME_PREFIX)) return { ok: false, reason: 'bad_format' };
  const b = Buffer.from(frame.slice(FRAME_PREFIX.length), 'base64url');
  const decoded = decodeCredential(b);
  if (!decoded || b.length !== decoded.length + SIGNATURE_BYTES + 4 + SIGNATURE_BYTES) {
    return { ok: false, reason: 'bad_format' };
  }
  const { credential, length } = decoded;
  const credentialBytes = b.subarray(0, length);
  const serverSignature = b.subarray(length, length + SIGNATURE_BYTES);
  const signed = b.subarray(0, length + SIGNATURE_BYTES);
  const time = b.subarray(length + SIGNATURE_BYTES, length + SIGNATURE_BYTES + 4);
  const deviceSignature = b.subarray(length + SIGNATURE_BYTES + 4);

  const serverKey = serverKeys.get(credential.keyId);
  if (!serverKey) return { ok: false, reason: 'unknown_key', credential };
  const serverOk = verify(
    null,
    Buffer.concat([CREDENTIAL_CONTEXT, credentialBytes]),
    publicKeyFromRaw(serverKey),
    serverSignature,
  );
  if (!serverOk) return { ok: false, reason: 'bad_server_signature', credential };
  const deviceOk = verify(
    null,
    Buffer.concat([FRAME_CONTEXT, signed, time]),
    publicKeyFromRaw(credential.devicePublicKey),
    deviceSignature,
  );
  if (!deviceOk) return { ok: false, reason: 'bad_device_signature', credential };

  const frameTime = time.readUInt32BE(0);
  if (nowSeconds - frameTime > MAX_FRAME_AGE_S)
    return { ok: false, reason: 'stale_frame', credential };
  if (frameTime - nowSeconds > MAX_FRAME_AGE_S)
    return { ok: false, reason: 'future_frame', credential };
  if (nowSeconds < credential.validFrom) return { ok: false, reason: 'not_yet_valid', credential };
  if (nowSeconds >= credential.validUntil) return { ok: false, reason: 'expired', credential };
  return { ok: true, credential, frameTime, shortCode: shortCode(signed) };
}
