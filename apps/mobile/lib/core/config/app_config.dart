import 'dart:io' show Platform;

/// Build-time settings, passed with `--dart-define`. `make dev` sets
/// LOOPI_API_URL for each simulator.
class AppConfig {
  const AppConfig({
    required this.apiUrl,
    this.googleIosClientId = '',
    this.googleServerClientId = '',
  });

  factory AppConfig.fromEnvironment() {
    const apiUrl = String.fromEnvironment('LOOPI_API_URL');
    return AppConfig(
      apiUrl: apiUrl.isNotEmpty ? apiUrl : _defaultApiUrl(),
      googleIosClientId: const String.fromEnvironment(
        'LOOPI_GOOGLE_IOS_CLIENT_ID',
      ),
      googleServerClientId: const String.fromEnvironment(
        'LOOPI_GOOGLE_SERVER_CLIENT_ID',
      ),
    );
  }

  /// Base URL of the API, without the /v1 suffix.
  final String apiUrl;

  /// Google OAuth client for iOS. Needed for Google sign-in on iOS.
  final String googleIosClientId;

  /// Google web client ID, which the server checks tokens against. Needed
  /// for Google sign-in on Android.
  final String googleServerClientId;

  /// The Android emulator reaches the host through 10.0.2.2.
  static String _defaultApiUrl() =>
      Platform.isAndroid ? 'http://10.0.2.2:8080' : 'http://127.0.0.1:8080';
}
