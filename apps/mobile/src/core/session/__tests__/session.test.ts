import type { ApiClient, Session } from '@loopi/api-client';

import { SessionManager } from '../session';
import { memoryStorage } from '../storage';

const now = Date.parse('2026-12-07T10:00:00Z');
const user = {
  id: 'u1',
  email: 'ana@example.com',
  display_name: 'Ana',
  role: 'rider',
  locale: 'en',
  created_at: '2026-12-01T00:00:00Z',
  photo_updated_at: null,
} as const;

function sessionFrom(n: number): Session {
  return {
    access_token: `access-${n}`,
    access_token_expires_at: new Date(now + 15 * 60_000).toISOString(),
    refresh_token: `refresh-${n}`,
    refresh_token_expires_at: new Date(now + 30 * 86_400_000).toISOString(),
    user: { ...user },
    is_new_user: false,
  };
}

/** A fake API whose refresh answers in turn with the given status codes. */
function fakeApi(statuses: number[]) {
  const calls: string[] = [];
  let n = 1;
  const api = {
    POST: jest.fn(async (path: string, init: { body: { refresh_token: string } }) => {
      calls.push(`${path} ${init.body.refresh_token}`);
      const status = statuses.shift() ?? 200;
      if (status === 0) throw new TypeError('Network request failed');
      const response = new Response(null, { status });
      if (status === 200) return { data: sessionFrom(++n), response };
      if (status === 204) return { response };
      return { error: { error: { code: 'token_invalid', message: '' } }, response };
    }),
  };
  return { api: api as unknown as ApiClient, calls };
}

describe('SessionManager', () => {
  it('opens on sign-in without a saved session', async () => {
    const manager = new SessionManager(
      memoryStorage(),
      () => fakeApi([]).api,
      () => now,
    );
    await manager.restore();
    expect(manager.store.getState().status).toBe('signedOut');
  });

  it('keeps the session across launches, but not the access token', async () => {
    const storage = memoryStorage();
    const first = new SessionManager(
      storage,
      () => fakeApi([]).api,
      () => now,
    );
    await first.start(sessionFrom(1));
    expect(first.currentAccessToken()).toBe('access-1');

    const second = new SessionManager(
      storage,
      () => fakeApi([]).api,
      () => now,
    );
    await second.restore();
    expect(second.store.getState()).toMatchObject({
      status: 'signedIn',
      user: { email: 'ana@example.com' },
    });
    expect(second.currentAccessToken()).toBeUndefined();
    expect(second.canRefresh()).toBe(true);
    expect(JSON.stringify([...storage.values.values()])).not.toContain('access-1');
  });

  it('drops a saved session whose refresh token has run out', async () => {
    const storage = memoryStorage();
    await new SessionManager(
      storage,
      () => fakeApi([]).api,
      () => now,
    ).start(sessionFrom(1));
    const later = new SessionManager(
      storage,
      () => fakeApi([]).api,
      () => now + 31 * 86_400_000,
    );
    await later.restore();
    expect(later.store.getState().status).toBe('signedOut');
    expect(storage.values.size).toBe(0);
  });

  it('refreshes once for simultaneous callers', async () => {
    const { api, calls } = fakeApi([200]);
    const manager = new SessionManager(
      memoryStorage(),
      () => api,
      () => now,
    );
    await manager.start(sessionFrom(1));
    const tokens = await Promise.all([manager.refresh(), manager.refresh()]);
    expect(tokens).toEqual(['access-2', 'access-2']);
    expect(calls).toEqual(['/v1/auth/refresh refresh-1']);
  });

  it('signs out when the API rejects the refresh token, not when offline', async () => {
    const { api } = fakeApi([0, 401]);
    const manager = new SessionManager(
      memoryStorage(),
      () => api,
      () => now,
    );
    await manager.start(sessionFrom(1));

    await expect(manager.refresh()).resolves.toBeUndefined();
    expect(manager.store.getState().status).toBe('signedIn');

    await expect(manager.refresh()).resolves.toBeUndefined();
    expect(manager.store.getState().status).toBe('signedOut');
  });

  it('guest mode lasts until sign-in is asked for', async () => {
    const manager = new SessionManager(
      memoryStorage(),
      () => fakeApi([]).api,
      () => now,
    );
    await manager.restore();
    manager.continueAsGuest();
    expect(manager.store.getState().status).toBe('guest');
    manager.showSignIn();
    expect(manager.store.getState().status).toBe('signedOut');
  });

  it('signs out and tells the API', async () => {
    const { api, calls } = fakeApi([204]);
    const storage = memoryStorage();
    const manager = new SessionManager(
      storage,
      () => api,
      () => now,
    );
    await manager.start(sessionFrom(1));
    await manager.signOut();
    expect(manager.store.getState().status).toBe('signedOut');
    expect(storage.values.size).toBe(0);
    expect(calls).toEqual(['/v1/auth/logout refresh-1']);
  });

  it('keeps a changed user across launches', async () => {
    const storage = memoryStorage();
    const manager = new SessionManager(
      storage,
      () => fakeApi([]).api,
      () => now,
    );
    await manager.start(sessionFrom(1));
    await manager.setUser({ ...user, display_name: 'Ana Petrova' });
    expect(manager.store.getState().user?.display_name).toBe('Ana Petrova');

    const later = new SessionManager(
      storage,
      () => fakeApi([]).api,
      () => now,
    );
    await later.restore();
    expect(later.store.getState().user?.display_name).toBe('Ana Petrova');
  });

  it('forgets a deleted account without calling the API', async () => {
    const { api, calls } = fakeApi([]);
    const storage = memoryStorage();
    const manager = new SessionManager(
      storage,
      () => api,
      () => now,
    );
    await manager.start(sessionFrom(1));
    await manager.forget();
    expect(manager.store.getState().status).toBe('signedOut');
    expect(storage.values.size).toBe(0);
    expect(calls).toEqual([]);
  });
});
