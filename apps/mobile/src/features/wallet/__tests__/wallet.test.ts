import vectors from '../../../../../../docs/ticket-qr-vectors.json';
import { memoryStorage } from '@/core/session/storage';

import { buildFrame } from '../qr';
import { missingCredentials, runningFor, type StoredCredential, Wallet } from '../wallet';

const seed = (h: string) => Uint8Array.from(h.match(/../g)!, (x) => parseInt(x, 16));
const validFrom = vectors.credential_fields.valid_from * 1000;
const validUntil = vectors.credential_fields.valid_until * 1000;

function setup(nowMs = validFrom + 60_000) {
  const storage = memoryStorage();
  const clock = { now: nowMs };
  const wallet = new Wallet(
    storage,
    () => seed(vectors.device_seed),
    () => clock.now,
  );
  return { storage, clock, wallet };
}

const issued = (serverTimeMs: number) => ({
  credential: vectors.signed_credential,
  server_time: new Date(serverTimeMs).toISOString(),
});

describe('wallet', () => {
  it('makes the phone key once and keeps it', async () => {
    const random = jest.fn(() => seed(vectors.device_seed));
    const storage = memoryStorage();
    const first = new Wallet(storage, random);
    expect(await first.publicKey()).toBe(vectors.device_public_key);
    expect(await new Wallet(storage, random).publicKey()).toBe(vectors.device_public_key);
    expect(random).toHaveBeenCalledTimes(1);
  });

  it('registers the key once per rider', async () => {
    const { wallet } = setup();
    const register = jest.fn(async () => undefined);
    await wallet.ensureRegistered('rider-1', register);
    await wallet.ensureRegistered('rider-1', register);
    expect(register).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledWith(vectors.device_public_key);
    await wallet.ensureRegistered('rider-2', register);
    expect(register).toHaveBeenCalledTimes(2);
  });

  it('keeps a credential and drops it once it runs out', async () => {
    const { wallet, clock } = setup();
    const saved = await wallet.save('rider-1', issued(clock.now));
    expect(saved).toMatchObject({
      ticketIds: vectors.credential_fields.ticket_ids,
      productCode: 'M30',
      validFrom,
      validUntil,
      serverOffsetMs: 0,
    });
    expect(await wallet.all()).toHaveLength(1);
    clock.now = validUntil;
    expect(await wallet.all()).toEqual([]);
  });

  it('replaces the credential for the same tickets', async () => {
    const { wallet, clock } = setup();
    await wallet.save('rider-1', issued(clock.now));
    await wallet.save('rider-1', issued(clock.now + 5000));
    const all = await wallet.all();
    expect(all).toHaveLength(1);
    expect(all[0]!.serverOffsetMs).toBe(5000);
  });

  it("builds the frame on the server's clock, changing every 30 seconds", async () => {
    const { wallet, clock } = setup(vectors.frame_time * 1000 - 7000);
    // The phone runs 7 seconds slow.
    const c = await wallet.save('rider-1', issued(vectors.frame_time * 1000));
    clock.now += 12_000;
    expect(await wallet.frame(c)).toBe(vectors.frame);
    clock.now += 20_000;
    expect(await wallet.frame(c)).toBe(
      buildFrame(vectors.signed_credential, seed(vectors.device_seed), vectors.frame_time + 30),
    );
  });

  it('forgets credentials on sign-out but keeps the phone key', async () => {
    const { wallet, clock, storage } = setup();
    await wallet.publicKey();
    await wallet.save('rider-1', issued(clock.now));
    await wallet.clear();
    expect(await wallet.all()).toEqual([]);
    expect(storage.values.has('loopi.deviceKey')).toBe(true);
  });
});

describe('which credentials to show and fetch', () => {
  const c = (over: Partial<StoredCredential>): StoredCredential => ({
    userId: 'rider-1',
    signed: '',
    ticketIds: ['a'],
    productCode: 'M30',
    validFrom: 0,
    validUntil: 10_000,
    serverOffsetMs: 0,
    ...over,
  });

  it("shows the rider's running ones, ending soonest first", () => {
    const list = [
      c({ ticketIds: ['day'], validUntil: 90_000 }),
      c({ ticketIds: ['m30'], validUntil: 20_000 }),
      c({ ticketIds: ['ended'], validUntil: 4_000 }),
      c({ ticketIds: ['theirs'], userId: 'rider-2' }),
    ];
    expect(runningFor(list, 'rider-1', 5_000).map((x) => x.ticketIds[0])).toEqual(['m30', 'day']);
  });

  it('asks only for active tickets with no credential yet', () => {
    const stored = [c({ ticketIds: ['a', 'b'] })];
    expect(missingCredentials([{ id: 'a' }, { id: 'b' }, { id: 'c' }], stored)).toEqual(['c']);
  });
});
