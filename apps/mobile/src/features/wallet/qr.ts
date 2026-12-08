import * as ed from '@noble/ed25519';
import { sha256, sha512 } from '@noble/hashes/sha2.js';

/**
 * The phone's side of the offline ticket QR (docs/ticket-qr.md): it keeps
 * the credential the server signed and, every 30 seconds, shows a frame of
 * the credential, the time and its own signature. The API has the other copy
 * (apps/api/src/signing/ticket-qr.ts); docs/ticket-qr-vectors.json keeps the
 * two in step.
 */

// React Native has no WebCrypto: noble hashes with @noble/hashes instead.
ed.hashes.sha512 = sha512;
ed.hashes.sha512Async = (m) => Promise.resolve(sha512(m));

export const FRAME_PREFIX = 'LP1:';
/** A new frame this often; checkers refuse one older than 45 seconds. */
export const FRAME_SECONDS = 30;
const FRAME_CONTEXT = new TextEncoder().encode('loopi-frame-v1');

export interface Credential {
  keyId: string;
  ticketIds: string[];
  productCode: string;
  /** Unix seconds. */
  validFrom: number;
  validUntil: number;
  devicePublicKey: Uint8Array;
}

// ── base64url ───────────────────────────────────────────────────────────────

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function toBase64Url(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i]! << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const chars = i + 2 < bytes.length ? 4 : i + 1 < bytes.length ? 3 : 2;
    for (let c = 0; c < chars; c++) out += alphabet[(n >> (18 - 6 * c)) & 63];
  }
  return out;
}

export function fromBase64Url(text: string): Uint8Array {
  const clean = text.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const out = new Uint8Array(Math.floor((clean.length * 6) / 8));
  let bits = 0;
  let value = 0;
  let at = 0;
  for (const ch of clean) {
    const v = alphabet.indexOf(ch);
    if (v < 0) throw new Error('not base64url');
    value = (value << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[at++] = (value >> bits) & 255;
    }
  }
  return out;
}

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

// ── credential ──────────────────────────────────────────────────────────────

/** Reads the signed credential the server sent (base64url). Throws if it isn't one. */
export function readCredential(signedCredential: string): Credential {
  const b = fromBase64Url(signedCredential);
  let at = 0;
  const take = (n: number) => {
    if (at + n > b.length) throw new Error('short credential');
    const part = b.subarray(at, at + n);
    at += n;
    return part;
  };
  if (take(1)[0] !== 1) throw new Error('unknown credential version');
  const keyId = hex(take(8));
  const count = take(1)[0]!;
  const ticketIds = Array.from({ length: count }, () => {
    const h = hex(take(16));
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  });
  const productCode = String.fromCharCode(...take(take(1)[0]!));
  const times = take(8);
  const view = new DataView(times.buffer, times.byteOffset, 8);
  const devicePublicKey = take(32).slice();
  if (b.length - at !== 64) throw new Error('credential signature missing');
  return {
    keyId,
    ticketIds,
    productCode,
    validFrom: view.getUint32(0),
    validUntil: view.getUint32(4),
    devicePublicKey,
  };
}

/** A short code to read out: 6 Crockford base32 characters from the signed credential. */
export function shortCode(signedCredential: string): string {
  const crockford = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const digest = sha256(fromBase64Url(signedCredential));
  let bits = ((digest[0]! << 24) | (digest[1]! << 16) | (digest[2]! << 8) | digest[3]!) >>> 0;
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += crockford[(bits >>> 27) & 31];
    bits = (bits << 5) >>> 0;
  }
  return code;
}

// ── frame ───────────────────────────────────────────────────────────────────

/** The QR text for one moment: the credential, the time and the phone's signature. */
export function buildFrame(
  signedCredential: string,
  deviceSecretKey: Uint8Array,
  frameTime: number,
): string {
  const signed = fromBase64Url(signedCredential);
  const time = new Uint8Array(4);
  new DataView(time.buffer).setUint32(0, frameTime);
  const signature = ed.sign(concat(FRAME_CONTEXT, signed, time), deviceSecretKey);
  return FRAME_PREFIX + toBase64Url(concat(signed, time, signature));
}

/** The phone's public key for a secret key, base64url, as `PUT /me/device` takes it. */
export function devicePublicKey(secretKey: Uint8Array): string {
  return toBase64Url(ed.getPublicKey(secretKey));
}

/** The frame time window a moment falls in, so the QR changes every 30 seconds. */
export function frameTimeAt(nowSeconds: number): number {
  return nowSeconds - (nowSeconds % FRAME_SECONDS);
}
