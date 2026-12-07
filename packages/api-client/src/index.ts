import createFetchClient, { type ClientOptions } from 'openapi-fetch';

import type { components, operations, paths } from './schema';

export type { components, operations, paths };

/** A typed client for the Loopi API, generated from `apps/api/openapi.json`. */
export function createApiClient(options: ClientOptions) {
  return createFetchClient<paths>(options);
}

export type ApiClient = ReturnType<typeof createApiClient>;

type Schemas = components['schemas'];
export type Session = Schemas['SessionDto'];
export type User = Schemas['UserDto'];
export type AuthProviders = Schemas['AuthProvidersDto'];
export type ApiErrorBody = Schemas['ErrorDto'];
export type Locale = User['locale'];
