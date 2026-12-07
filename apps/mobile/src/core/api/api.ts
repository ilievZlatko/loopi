import { createApiClient } from '@loopi/api-client';
import { useStore } from 'zustand';

import { config } from '../config';
import { SessionManager } from '../session/session';
import { secureStorage } from '../session/storage';
import { createAuthedFetch } from './authed-fetch';

/** Calls the API without the session: sign-in, sign-up and refresh. */
export const publicApi = createApiClient({
  baseUrl: config.apiUrl,
  // Looked up on each call, so tests can replace it.
  fetch: (request) => globalThis.fetch(request),
});

export const session = new SessionManager(secureStorage, () => publicApi);

/** Calls the API as the signed-in rider. */
export const api = createApiClient({
  baseUrl: config.apiUrl,
  fetch: createAuthedFetch((request) => globalThis.fetch(request), session),
});

export function useSession() {
  return useStore(session.store);
}
