import { router } from 'expo-router';

/** Why a guest is being asked to sign in; picks the prompt's words and icon. */
export type SignInReason = 'buy' | 'favourite';

const REASONS: readonly SignInReason[] = ['buy', 'favourite'];

/** A reason from route params; anything else reads as buying, the commonest. */
export function parseSignInReason(value: unknown): SignInReason {
  return REASONS.includes(value as SignInReason) ? (value as SignInReason) : 'buy';
}

/**
 * Asks a guest to sign in for something only riders can do (scope 6:
 * "only when they need to"). Opens a short sheet with the reason, Sign in
 * and Not now, so the guest stays where they were if they decline.
 */
export function askToSignIn(reason: SignInReason): void {
  router.push({ pathname: '/sign-in-prompt', params: { reason } });
}
