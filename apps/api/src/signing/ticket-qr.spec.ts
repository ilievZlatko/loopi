import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  buildFrame,
  checkFrame,
  encodeCredential,
  keyIdOf,
  privateKeyFromSeed,
  rawPublicKey,
  signCredential,
} from './ticket-qr';

const vectors = JSON.parse(
  readFileSync(join(__dirname, '../../../../docs/ticket-qr-vectors.json'), 'utf8'),
) as {
  server_seed: string;
  server_public_key: string;
  key_id: string;
  device_seed: string;
  device_public_key: string;
  credential_fields: {
    ticket_ids: string[];
    product_code: string;
    valid_from: number;
    valid_until: number;
  };
  credential_hex: string;
  signed_credential: string;
  short_code: string;
  frame_time: number;
  frame: string;
  checks: { name: string; frame: string; now: number; expect: string }[];
};

const server = privateKeyFromSeed(Buffer.from(vectors.server_seed, 'hex'));
const device = privateKeyFromSeed(Buffer.from(vectors.device_seed, 'hex'));
const keys = new Map([[vectors.key_id, Buffer.from(vectors.server_public_key, 'base64url')]]);
const fields = {
  keyId: vectors.key_id,
  ticketIds: vectors.credential_fields.ticket_ids,
  productCode: vectors.credential_fields.product_code,
  validFrom: vectors.credential_fields.valid_from,
  validUntil: vectors.credential_fields.valid_until,
  devicePublicKey: Buffer.from(vectors.device_public_key, 'base64url'),
};

describe('ticket QR, against the shared test vectors', () => {
  it('derives the keys and the key ID', () => {
    expect(rawPublicKey(server).toString('base64url')).toBe(vectors.server_public_key);
    expect(rawPublicKey(device).toString('base64url')).toBe(vectors.device_public_key);
    expect(keyIdOf(rawPublicKey(server))).toBe(vectors.key_id);
  });

  it('encodes and signs the credential byte for byte', () => {
    expect(encodeCredential(fields).toString('hex')).toBe(vectors.credential_hex);
    expect(signCredential(fields, server)).toBe(vectors.signed_credential);
  });

  it('builds the same frame', () => {
    expect(buildFrame(vectors.signed_credential, device, vectors.frame_time)).toBe(vectors.frame);
  });

  it('accepts a fresh frame and reads the credential and short code from it', () => {
    const result = checkFrame(vectors.frame, keys, vectors.frame_time + 10);
    expect(result).toMatchObject({
      ok: true,
      shortCode: vectors.short_code,
      credential: { ticketIds: fields.ticketIds, productCode: 'M30' },
    });
  });

  it.each(vectors.checks)('$name: $expect', ({ frame, now, expect: expected }) => {
    const result = checkFrame(frame, keys, now);
    expect(result.ok ? 'ok' : result.reason).toBe(expected);
  });

  it('refuses a credential signed by a key the checker does not know', () => {
    expect(checkFrame(vectors.frame, new Map(), vectors.frame_time)).toMatchObject({
      ok: false,
      reason: 'unknown_key',
    });
  });
});
