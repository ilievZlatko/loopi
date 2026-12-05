import '../../../core/api/api_exception.dart';
import '../../../l10n/app_localizations.dart';
import '../data/social_sign_in.dart';

/// The text to show for a failed sign-in step.
String authErrorMessage(AppLocalizations l10n, Object error) {
  if (error is SocialSignInException) return l10n.errorProviderFailed;
  if (error is! ApiException) return l10n.errorServer;
  return switch (error.code) {
    ApiException.networkCode => l10n.errorOffline,
    'rate_limited' => _rateLimited(l10n, error.retryAfter),
    'invalid_credentials' => l10n.wrongEmailOrPassword,
    'email_taken' => l10n.emailTaken,
    'weak_password' => l10n.passwordTooShort,
    'invalid_request' => l10n.emailInvalid,
    'token_invalid' || 'provider_disabled' => l10n.errorProviderFailed,
    _ => l10n.errorServer,
  };
}

/// Short waits in seconds; a locked account (15 minutes) in minutes.
String _rateLimited(AppLocalizations l10n, Duration? wait) {
  final seconds = wait?.inSeconds ?? 60;
  if (seconds <= 120) return l10n.errorRateLimited(seconds);
  return l10n.errorLocked((seconds / 60).ceil());
}
