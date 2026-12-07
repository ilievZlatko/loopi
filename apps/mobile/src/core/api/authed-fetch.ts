export interface TokenSource {
  currentAccessToken(): string | undefined;
  canRefresh(): boolean;
  refresh(): Promise<string | undefined>;
}

/**
 * A fetch that adds the access token, refreshing it first when it has run
 * out, and refreshes once more if the API still answers 401.
 */
export function createAuthedFetch(baseFetch: typeof fetch, tokens: TokenSource) {
  return async (request: Request): Promise<Response> => {
    const send = (token: string | undefined) => {
      const attempt = request.clone();
      if (token) attempt.headers.set('Authorization', `Bearer ${token}`);
      return baseFetch(attempt);
    };
    const token =
      tokens.currentAccessToken() ?? (tokens.canRefresh() ? await tokens.refresh() : undefined);
    const response = await send(token);
    if (response.status !== 401 || !token) return response;
    const fresh = await tokens.refresh();
    return fresh ? send(fresh) : response;
  };
}
