import type { TFunction } from 'i18next';

import { ApiException } from '@/core/api/errors';

/** The message for a failed sign-in step. */
export function authErrorMessage(t: TFunction, error: unknown): string {
  if (!(error instanceof ApiException)) return t('errors.server');
  switch (error.code) {
    case 'offline':
      return t('errors.offline');
    case 'invalid_credentials':
      return t('auth.wrongEmailOrPassword');
    case 'email_taken':
      return t('auth.emailTaken');
    case 'weak_password':
      return t('auth.passwordTooShort');
    case 'invalid_request':
      return t('auth.emailInvalid');
    case 'code_invalid':
      return t('auth.resetCodeInvalid');
    case 'token_invalid':
    case 'provider_disabled':
      return t('auth.providerFailed');
    case 'rate_limited': {
      const seconds = error.retryAfter ?? 60;
      return seconds > 60
        ? t('errors.locked', { minutes: Math.ceil(seconds / 60) })
        : t('errors.rateLimited', { seconds });
    }
    default:
      return t('errors.server');
  }
}

/** A light check; the API has the final say. */
export function looksLikeEmail(value: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.trim());
}
