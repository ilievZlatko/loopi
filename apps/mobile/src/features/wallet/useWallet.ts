import { getRandomBytes } from 'expo-crypto';
import { useEffect, useState } from 'react';
import { create } from 'zustand';

import { api, useSession } from '@/core/api/api';
import { ApiException, guardApi } from '@/core/api/errors';
import { secureStorage } from '@/core/session/storage';
import { useMyTickets } from '@/features/tickets/queries';

import { FRAME_SECONDS } from './qr';
import { missingCredentials, runningFor, type StoredCredential, Wallet } from './wallet';

export const wallet = new Wallet(secureStorage, getRandomBytes);

/** How often to ask again for a missing credential. */
const RETRY_MS = 15_000;

const useCredentials = create<{ list: StoredCredential[]; loaded: boolean; failed: boolean }>(
  () => ({ list: [], loaded: false, failed: false }),
);

async function reload() {
  useCredentials.setState({ list: await wallet.all(), loaded: true });
}

/** Asks the API for a credential, registering the phone first when it must. */
async function fetchCredential(userId: string, ticketId: string) {
  const register = async (publicKey: string) => {
    await guardApi(() => api.PUT('/v1/me/device', { body: { public_key: publicKey } }));
  };
  const get = () =>
    guardApi(() => api.GET('/v1/tickets/{id}/credential', { params: { path: { id: ticketId } } }));
  await wallet.ensureRegistered(userId, register);
  try {
    return await get();
  } catch (error) {
    if (!(error instanceof ApiException) || error.code !== 'no_device') throw error;
    // The API lost the key (a new database, another phone signed in): send it again.
    await wallet.forgetRegistration();
    await wallet.ensureRegistered(userId, register);
    return get();
  }
}

/**
 * Keeps a credential on the phone for every active ticket, so it shows and
 * scans with no connection. Mounted once, in the tab layout. Signing out
 * forgets them.
 */
export function useCredentialSync() {
  const session = useSession();
  const userId = session.user?.id;
  const tickets = useMyTickets();

  useEffect(() => {
    void reload();
  }, []);

  useEffect(() => {
    if (session.status === 'signedOut') {
      void wallet.clear().then(reload);
    }
  }, [session.status]);

  const active = tickets.data?.filter((t) => t.status === 'active');
  const wanted = active?.map((t) => t.id).join(',') ?? '';

  // While an active ticket has no credential on the phone, try again every
  // 15 seconds: one attempt can stall or fail (offline, the app in the
  // background), and the ticket list may not change again to start another.
  const stored = useCredentials((s) => s.list);
  const lacking =
    !!userId &&
    !!wanted &&
    missingCredentials(
      wanted.split(',').map((id) => ({ id })),
      stored.filter((c) => c.userId === userId),
    ).length > 0;
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!lacking) return;
    const id = setInterval(() => setAttempt((n) => n + 1), RETRY_MS);
    return () => clearInterval(id);
  }, [lacking]);

  useEffect(() => {
    if (!userId || !wanted) return;
    let cancelled = false;
    void (async () => {
      // One credential covers every ticket of a purchase, so ask again after each.
      let failed = false;
      for (;;) {
        const missing = missingCredentials(
          wanted.split(',').map((id) => ({ id })),
          (await wallet.all()).filter((c) => c.userId === userId),
        );
        const next = missing[0];
        if (!next || cancelled) break;
        try {
          await wallet.save(userId, await fetchCredential(userId, next));
        } catch {
          failed = true;
          break; // Offline or refused: try again when the tickets change or reload.
        }
      }
      if (cancelled) return;
      useCredentials.setState({ failed });
      await reload();
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, wanted, attempt]);
}

/** The current time, every `ms`. */
export function useNow(ms: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** The rider's running tickets on this phone, ending soonest first. Works offline. */
export function useActiveCredentials(): StoredCredential[] {
  const userId = useSession().user?.id;
  const list = useCredentials((s) => s.list);
  const now = useNow(5000);
  return userId ? runningFor(list, userId, now) : [];
}

/**
 * Where the wallet stands: still reading the phone's store, or a credential
 * the rider needs couldn't be fetched (offline, or the API refused).
 */
export function useWalletStatus() {
  const loaded = useCredentials((s) => s.loaded);
  const failed = useCredentials((s) => s.failed);
  return { loaded, failed };
}

/** The QR text for a credential and the seconds until the next one. */
export function useFrame(credential: StoredCredential | undefined) {
  const now = useNow(1000);
  const [frame, setFrame] = useState<string>();
  const serverSeconds = Math.floor((now + (credential?.serverOffsetMs ?? 0)) / 1000);
  const window = serverSeconds - (serverSeconds % FRAME_SECONDS);

  useEffect(() => {
    if (!credential) return;
    let cancelled = false;
    void wallet.frame(credential).then((f) => {
      if (!cancelled) setFrame(f);
    });
    return () => {
      cancelled = true;
    };
  }, [credential, window]);

  return {
    frame: credential ? frame : undefined,
    nextIn: FRAME_SECONDS - (serverSeconds - window),
  };
}
