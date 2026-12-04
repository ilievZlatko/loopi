import 'user.dart';

/// A signed-in session. The access token lives only in memory; the refresh
/// token and user are kept in secure storage.
class Session {
  const Session({
    required this.user,
    required this.refreshToken,
    this.accessToken,
    this.accessExpiresAt,
    this.isNewUser = false,
  });

  factory Session.fromJson(Map<String, dynamic> json) => Session(
    accessToken: json['access_token'] as String,
    accessExpiresAt: DateTime.parse(json['access_token_expires_at'] as String),
    refreshToken: json['refresh_token'] as String,
    user: User.fromJson(json['user'] as Map<String, dynamic>),
    isNewUser: json['is_new_user'] as bool? ?? false,
  );

  final User user;
  final String refreshToken;
  final String? accessToken;
  final DateTime? accessExpiresAt;
  final bool isNewUser;

  /// Whether the access token is good for at least [margin] more.
  bool hasFreshAccessToken(
    DateTime now, {
    Duration margin = const Duration(seconds: 30),
  }) =>
      accessToken != null &&
      accessExpiresAt != null &&
      accessExpiresAt!.isAfter(now.add(margin));
}

/// Which sign-in methods the server has on.
class AuthProviders {
  const AuthProviders({this.google = false, this.apple = false});

  factory AuthProviders.fromJson(Map<String, dynamic> json) => AuthProviders(
    google: json['google'] as bool? ?? false,
    apple: json['apple'] as bool? ?? false,
  );

  final bool google;
  final bool apple;
}

/// The answer to a code request.
class CodeSent {
  const CodeSent({required this.resendAfter, required this.expiresIn});

  factory CodeSent.fromJson(Map<String, dynamic> json) => CodeSent(
    resendAfter: Duration(seconds: json['resend_after_seconds'] as int),
    expiresIn: Duration(seconds: json['expires_in_seconds'] as int),
  );

  final Duration resendAfter;
  final Duration expiresIn;
}
