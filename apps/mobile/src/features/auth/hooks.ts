import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { publicApi, session } from '@/core/api/api';
import { guardApi } from '@/core/api/errors';
import type { Language } from '@/core/i18n';

import { authErrorMessage } from './messages';
import {
  type Provider,
  providerAvailableOnDevice,
  providerToken,
  SignInCancelled,
} from './providers';

/** Google and Apple, when both the API and this phone can use them. */
export function useAvailableProviders(): Provider[] {
  const { data } = useQuery({
    queryKey: ['auth', 'providers'],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const enabled = await guardApi(() => publicApi.GET('/v1/auth/providers'));
      const candidates: Provider[] = ['apple', 'google'];
      const usable = await Promise.all(
        candidates.map(async (p) => enabled[p] && (await providerAvailableOnDevice(p))),
      );
      return candidates.filter((_, i) => usable[i]);
    },
  });
  return data ?? [];
}

/** The Google and Apple buttons, shown even before they're set up. */
export const shownProviders: Provider[] = ['apple', 'google'];

/**
 * Signs in with Google or Apple; the message is set when it fails, or when
 * the provider isn't in `available` (not set up on the API or in this build).
 */
export function useProviderSignIn(available: Provider[]) {
  const { t, i18n } = useTranslation();
  const [busy, setBusy] = useState<Provider>();
  const [error, setError] = useState<string | null>(null);

  async function signIn(provider: Provider) {
    if (!available.includes(provider)) {
      setError(t('auth.providerUnavailable', { provider: providerName(provider) }));
      return;
    }
    setBusy(provider);
    setError(null);
    try {
      const token = await providerToken(provider);
      const result = await guardApi(() =>
        publicApi.POST('/v1/auth/oauth/{provider}', {
          params: { path: { provider } },
          body: {
            id_token: token.idToken,
            nonce: token.nonce,
            display_name: token.displayName,
            locale: i18n.language as Language,
          },
        }),
      );
      await session.start(result);
    } catch (e) {
      if (!(e instanceof SignInCancelled)) setError(authErrorMessage(t, e));
    } finally {
      setBusy(undefined);
    }
  }

  return { busy, error, signIn };
}

function providerName(provider: Provider): string {
  return provider === 'apple' ? 'Apple' : 'Google';
}

/** A sign-in call that saves the session; `message` is set when it fails. */
export function useSessionMutation<Input>(
  call: (input: Input) => Promise<Parameters<typeof session.start>[0]>,
) {
  const { t } = useTranslation();
  const mutation = useMutation({
    mutationFn: async (input: Input) => session.start(await call(input)),
  });
  return { ...mutation, message: mutation.error ? authErrorMessage(t, mutation.error) : null };
}
