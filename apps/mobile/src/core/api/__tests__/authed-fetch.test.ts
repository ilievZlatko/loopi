import { createAuthedFetch, type TokenSource } from '../authed-fetch';

function tokens(
  current: string | undefined,
  refreshed: (string | undefined)[],
): TokenSource & { refreshes: number } {
  const source = {
    refreshes: 0,
    currentAccessToken: () => current,
    canRefresh: () => true,
    refresh: async () => {
      source.refreshes++;
      current = refreshed.shift();
      return current;
    },
  };
  return source;
}

const seen = (fetchMock: jest.Mock) =>
  fetchMock.mock.calls.map(([req]: [Request]) => req.headers.get('Authorization'));

describe('createAuthedFetch', () => {
  it('adds the access token', async () => {
    const fetchMock = jest.fn(async () => new Response('{}', { status: 200 }));
    const authed = createAuthedFetch(fetchMock, tokens('a1', []));
    await authed(new Request('http://api/v1/me'));
    expect(seen(fetchMock)).toEqual(['Bearer a1']);
  });

  it('refreshes first when the token has run out', async () => {
    const fetchMock = jest.fn(async () => new Response('{}', { status: 200 }));
    const source = tokens(undefined, ['a2']);
    await createAuthedFetch(fetchMock, source)(new Request('http://api/v1/me'));
    expect(seen(fetchMock)).toEqual(['Bearer a2']);
    expect(source.refreshes).toBe(1);
  });

  it('retries once with a fresh token after a 401, body included', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(new Response('{}', { status: 401 }))
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));
    const response = await createAuthedFetch(
      fetchMock,
      tokens('a1', ['a2']),
    )(new Request('http://api/v1/orders', { method: 'POST', body: '{"n":1}' }));
    expect(response.status).toBe(200);
    expect(seen(fetchMock)).toEqual(['Bearer a1', 'Bearer a2']);
    expect(await (fetchMock.mock.calls[1][0] as Request).text()).toBe('{"n":1}');
  });

  it('gives up when the refresh fails', async () => {
    const fetchMock = jest.fn(async () => new Response('{}', { status: 401 }));
    const response = await createAuthedFetch(
      fetchMock,
      tokens('a1', [undefined]),
    )(new Request('http://api/v1/me'));
    expect(response.status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
