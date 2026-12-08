import vectors from '../../../../../../docs/ticket-qr-vectors.json';
import {
  buildFrame,
  devicePublicKey,
  frameTimeAt,
  fromBase64Url,
  readCredential,
  shortCode,
  toBase64Url,
} from '../qr';

const seed = (h: string) => Uint8Array.from(h.match(/../g)!, (x) => parseInt(x, 16));

describe('ticket QR, against the shared test vectors', () => {
  it('derives the phone key the server registers', () => {
    expect(devicePublicKey(seed(vectors.device_seed))).toBe(vectors.device_public_key);
  });

  it('reads the signed credential', () => {
    const c = readCredential(vectors.signed_credential);
    expect(c).toMatchObject({
      keyId: vectors.key_id,
      ticketIds: vectors.credential_fields.ticket_ids,
      productCode: vectors.credential_fields.product_code,
      validFrom: vectors.credential_fields.valid_from,
      validUntil: vectors.credential_fields.valid_until,
    });
    expect(toBase64Url(c.devicePublicKey)).toBe(vectors.device_public_key);
  });

  it('builds the same frame as the API, byte for byte', () => {
    expect(
      buildFrame(vectors.signed_credential, seed(vectors.device_seed), vectors.frame_time),
    ).toBe(vectors.frame);
  });

  it('gives the same short code', () => {
    expect(shortCode(vectors.signed_credential)).toBe(vectors.short_code);
  });

  it('refuses something that is not a credential', () => {
    expect(() => readCredential('abc')).toThrow();
  });

  it('round-trips base64url of every length', () => {
    for (let n = 0; n < 8; n++) {
      const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 37 + n) & 255);
      expect(fromBase64Url(toBase64Url(bytes))).toEqual(bytes);
    }
  });

  it('changes the frame every 30 seconds', () => {
    expect(frameTimeAt(1000)).toBe(990);
    expect(frameTimeAt(1019)).toBe(990);
    expect(frameTimeAt(1020)).toBe(1020);
  });
});
