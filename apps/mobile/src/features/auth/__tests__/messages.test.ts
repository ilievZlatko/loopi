import i18n from '@/core/i18n';
import { ApiException } from '@/core/api/errors';

import { authErrorMessage, looksLikeEmail } from '../messages';

describe('authErrorMessage', () => {
  const t = i18n.getFixedT('en');

  it('names the problem', () => {
    expect(authErrorMessage(t, new ApiException('invalid_credentials', 401))).toBe(
      "That email or password isn't right.",
    );
    expect(authErrorMessage(t, new ApiException('offline'))).toMatch(/offline/);
    expect(authErrorMessage(t, new Error('boom'))).toMatch(/our side/);
  });

  it('tells a lock from a short wait', () => {
    expect(authErrorMessage(t, new ApiException('rate_limited', 429, 30))).toBe(
      'Too many tries. Wait 30 s and try again.',
    );
    expect(authErrorMessage(t, new ApiException('rate_limited', 429, 900))).toBe(
      'Too many wrong passwords. Try again in 15 min.',
    );
  });
});

describe('looksLikeEmail', () => {
  it('accepts emails and refuses the rest', () => {
    expect(looksLikeEmail(' ana@example.com ')).toBe(true);
    expect(looksLikeEmail('ana@example')).toBe(false);
    expect(looksLikeEmail('ana')).toBe(false);
  });
});
