import '../../../core/api/api_exception.dart';
import '../../../l10n/app_localizations.dart';
import '../data/social_sign_in.dart';

/// The text to show for a failed sign-in step.
String authErrorMessage(AppLocalizations l10n, Object error) {
  if (error is SocialSignInException) return l10n.errorProviderFailed;
  if (error is! ApiException) return l10n.errorServer;
  return switch (error.code) {
    ApiException.networkCode => l10n.errorOffline,
    'rate_limited' => l10n.errorRateLimited(error.retryAfter?.inSeconds ?? 60),
    'code_invalid' => l10n.codeWrong,
    'code_expired' => l10n.codeExpired,
    'too_many_attempts' => l10n.codeTooManyAttempts,
    'invalid_request' => l10n.emailInvalid,
    'token_invalid' || 'provider_disabled' => l10n.errorProviderFailed,
    _ => l10n.errorServer,
  };
}

/// Whether the code on screen can no longer work, so the user needs a new one.
bool codeIsDead(Object error) =>
    error is ApiException &&
    (error.code == 'code_expired' || error.code == 'too_many_attempts');
