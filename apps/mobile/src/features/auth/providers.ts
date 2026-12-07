import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

import { config } from '@/core/config';

export type Provider = 'apple' | 'google';

export interface ProviderToken {
  idToken: string;
  nonce?: string;
  displayName?: string;
}

/** The rider closed the provider's sheet; not an error to show. */
export class SignInCancelled extends Error {}

/** Whether this build and phone can use a provider at all. */
export async function providerAvailableOnDevice(provider: Provider): Promise<boolean> {
  if (provider === 'google') return Boolean(config.googleWebClientId);
  if (Platform.OS !== 'ios') return false;
  return AppleAuthentication.isAvailableAsync().catch(() => false);
}

/** Runs the provider's own sign-in and returns its ID token. */
export async function providerToken(provider: Provider): Promise<ProviderToken> {
  return provider === 'apple' ? appleToken() : googleToken();
}

async function appleToken(): Promise<ProviderToken> {
  // Apple puts the SHA-256 of this nonce in the token; the API checks it.
  const nonce = Crypto.randomUUID();
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashed,
    });
    if (!credential.identityToken) throw new Error('No identity token');
    const name = [credential.fullName?.givenName, credential.fullName?.familyName]
      .filter(Boolean)
      .join(' ');
    return { idToken: credential.identityToken, nonce, displayName: name || undefined };
  } catch (error) {
    if ((error as { code?: string }).code === 'ERR_REQUEST_CANCELED') throw new SignInCancelled();
    throw error;
  }
}

async function googleToken(): Promise<ProviderToken> {
  // Loaded only when Google is set up, so builds without it never touch it.
  const { GoogleSignin, isSuccessResponse } =
    await import('@react-native-google-signin/google-signin');
  GoogleSignin.configure({
    webClientId: config.googleWebClientId,
    iosClientId: config.googleIosClientId,
  });
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) throw new SignInCancelled();
  if (!response.data.idToken) throw new Error('No ID token');
  return { idToken: response.data.idToken, displayName: response.data.user.name ?? undefined };
}
