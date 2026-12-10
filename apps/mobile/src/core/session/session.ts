import type { ApiClient, Session, User } from '@loopi/api-client';
import { createStore, type StoreApi } from 'zustand/vanilla';

import { ApiException, guardApi } from '../api/errors';
import type { SecureStorage } from './storage';

const storageKey = 'loopi.session';
/** Refresh a little before the access token runs out. */
const accessMarginMs = 30_000;

export type SessionStatus = 'loading' | 'signedOut' | 'guest' | 'signedIn';

export interface SessionState {
  status: SessionStatus;
  user?: User;
}

interface StoredSession {
  refreshToken: string;
  refreshExpiresAt: string;
  user: User;
}

/**
 * Keeps the rider signed in. The refresh token and the user live in secure
 * storage; the access token only in memory. With no session the app shows
 * the sign-in screens; "Continue as guest" lasts until the app is closed.
 * Being offline keeps the session.
 */
export class SessionManager {
  readonly store: StoreApi<SessionState> = createStore<SessionState>(() => ({ status: 'loading' }));

  private access?: { token: string; expiresAt: number };
  private stored?: StoredSession;
  private refreshing?: Promise<string | undefined>;

  constructor(
    private readonly storage: SecureStorage,
    /** A client without the session, for the refresh call. */
    private readonly api: () => ApiClient,
    private readonly now: () => number = Date.now,
  ) {}

  /** Reads the saved session at launch. */
  async restore(): Promise<void> {
    let stored: StoredSession | undefined;
    try {
      const raw = await this.storage.get(storageKey);
      stored = raw ? (JSON.parse(raw) as StoredSession) : undefined;
    } catch {
      stored = undefined;
    }
    if (!stored || Date.parse(stored.refreshExpiresAt) <= this.now()) {
      if (stored) await this.storage.delete(storageKey);
      this.store.setState({ status: 'signedOut', user: undefined });
      return;
    }
    this.stored = stored;
    this.store.setState({ status: 'signedIn', user: stored.user });
  }

  /** Saves a session from sign-in, sign-up, a reset or a refresh. */
  async start(session: Session): Promise<void> {
    this.access = {
      token: session.access_token,
      expiresAt: Date.parse(session.access_token_expires_at),
    };
    this.stored = {
      refreshToken: session.refresh_token,
      refreshExpiresAt: session.refresh_token_expires_at,
      user: session.user,
    };
    await this.storage.set(storageKey, JSON.stringify(this.stored));
    this.store.setState({ status: 'signedIn', user: session.user });
  }

  continueAsGuest(): void {
    this.store.setState({ status: 'guest', user: undefined });
  }

  /** Back to the sign-in screens, e.g. from guest mode. */
  showSignIn(): void {
    if (this.store.getState().status === 'guest') this.store.setState({ status: 'signedOut' });
  }

  async signOut(): Promise<void> {
    const refreshToken = this.stored?.refreshToken;
    await this.clear();
    if (refreshToken) {
      // Best effort: the session is gone on this phone either way.
      await guardApi(() =>
        this.api().POST('/v1/auth/logout', { body: { refresh_token: refreshToken } }),
      ).catch(() => undefined);
    }
  }

  /** Keeps the user the API sent back after a change, such as a new name. */
  async setUser(user: User): Promise<void> {
    if (!this.stored) return;
    this.stored = { ...this.stored, user };
    await this.storage.set(storageKey, JSON.stringify(this.stored));
    this.store.setState({ user });
  }

  /** Forgets the session on this phone without telling the API: the account was deleted. */
  forget(): Promise<void> {
    return this.clear();
  }

  /** A valid access token, if there is one in memory. */
  currentAccessToken(): string | undefined {
    if (this.access && this.access.expiresAt - accessMarginMs > this.now())
      return this.access.token;
    return undefined;
  }

  canRefresh(): boolean {
    return this.stored !== undefined;
  }

  /**
   * Swaps the refresh token for a new session, once at a time. A rejected
   * token signs the rider out; a network failure keeps the session.
   */
  refresh(): Promise<string | undefined> {
    this.refreshing ??= this.doRefresh().finally(() => {
      this.refreshing = undefined;
    });
    return this.refreshing;
  }

  private async doRefresh(): Promise<string | undefined> {
    const refreshToken = this.stored?.refreshToken;
    if (!refreshToken) return undefined;
    try {
      const session = await guardApi(() =>
        this.api().POST('/v1/auth/refresh', { body: { refresh_token: refreshToken } }),
      );
      await this.start(session);
      return session.access_token;
    } catch (error) {
      if (error instanceof ApiException && (error.status === 401 || error.status === 400)) {
        await this.clear();
      }
      return undefined;
    }
  }

  private async clear(): Promise<void> {
    this.access = undefined;
    this.stored = undefined;
    await this.storage.delete(storageKey);
    this.store.setState({ status: 'signedOut', user: undefined });
  }
}
