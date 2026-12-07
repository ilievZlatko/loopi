import type { ApiErrorBody } from '@loopi/api-client';

/** A failed API call. `code` is the API's error code, or `offline`/`server`. */
export class ApiException extends Error {
  constructor(
    readonly code: string,
    readonly status?: number,
    /** Seconds from `Retry-After`. */
    readonly retryAfter?: number,
  ) {
    super(code);
    this.name = 'ApiException';
  }
}

type Result<T> = { data?: T; error?: ApiErrorBody | unknown; response: Response };

/**
 * Unwraps an openapi-fetch call: the data, or an `ApiException` with the
 * API's error code. Network failures become `offline`.
 */
export async function guardApi<T>(call: () => Promise<Result<T>>): Promise<T> {
  let result: Result<T>;
  try {
    result = await call();
  } catch (error) {
    if (error instanceof ApiException) throw error;
    throw new ApiException('offline');
  }
  const { data, error, response } = result;
  if (response.ok) return data as T;
  const code =
    (error as ApiErrorBody | undefined)?.error?.code ??
    (response.status >= 500 ? 'server' : 'unknown');
  const retryAfter = Number(response.headers.get('Retry-After')) || undefined;
  throw new ApiException(response.status >= 500 ? 'server' : code, response.status, retryAfter);
}
