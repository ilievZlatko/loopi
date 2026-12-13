import { router } from 'expo-router';

import { askToSignIn, parseSignInReason } from '../sign-in-prompt';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

describe('parseSignInReason', () => {
  it('keeps a known reason', () => {
    expect(parseSignInReason('buy')).toBe('buy');
    expect(parseSignInReason('favourite')).toBe('favourite');
  });

  it('reads anything else as buying', () => {
    expect(parseSignInReason(undefined)).toBe('buy');
    expect(parseSignInReason('admin')).toBe('buy');
    expect(parseSignInReason(['favourite'])).toBe('buy');
  });
});

describe('askToSignIn', () => {
  it('opens the prompt with the reason', () => {
    askToSignIn('favourite');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/sign-in-prompt',
      params: { reason: 'favourite' },
    });
  });
});
