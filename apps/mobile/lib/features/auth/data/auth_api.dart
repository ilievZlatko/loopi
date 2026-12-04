import 'package:dio/dio.dart';

import '../../../core/api/api_client.dart';
import '../domain/session.dart';
import '../domain/user.dart';

/// Credentials from a Google or Apple sign-in sheet.
class ProviderCredential {
  const ProviderCredential({
    required this.idToken,
    this.nonce,
    this.displayName,
  });

  final String idToken;

  /// The raw nonce, when the token carries its hash (Apple).
  final String? nonce;

  /// Apple shares the name only on the first sign-in.
  final String? displayName;
}

/// The auth endpoints. Every method throws ApiException on failure.
abstract interface class AuthApi {
  Future<AuthProviders> providers();
  Future<CodeSent> requestCode(String email, String locale);

  /// [displayName] comes from the create-account form. The server uses it
  /// only when this code creates the account.
  Future<Session> verifyCode(
    String email,
    String code,
    String locale, {
    String? displayName,
  });
  Future<Session> signInWithProvider(
    String provider,
    ProviderCredential credential,
    String locale,
  );
  Future<Session> refresh(String refreshToken);
  Future<void> logout(String refreshToken);
  Future<User> me();
}

class DioAuthApi implements AuthApi {
  /// [public] sends no token; [authed] carries the access token.
  DioAuthApi({required this._public, required this._authed});

  final Dio _public;
  final Dio _authed;

  @override
  Future<AuthProviders> providers() => guardApi(() async {
    final r = await _public.get<Map<String, dynamic>>('/auth/providers');
    return AuthProviders.fromJson(r.data!);
  });

  @override
  Future<CodeSent> requestCode(String email, String locale) =>
      guardApi(() async {
        final r = await _public.post<Map<String, dynamic>>(
          '/auth/otp/request',
          data: {'email': email, 'locale': locale},
        );
        return CodeSent.fromJson(r.data!);
      });

  @override
  Future<Session> verifyCode(
    String email,
    String code,
    String locale, {
    String? displayName,
  }) => guardApi(() async {
    final r = await _public.post<Map<String, dynamic>>(
      '/auth/otp/verify',
      data: {
        'email': email,
        'code': code,
        'locale': locale,
        'display_name': ?displayName,
      },
    );
    return Session.fromJson(r.data!);
  });

  @override
  Future<Session> signInWithProvider(
    String provider,
    ProviderCredential credential,
    String locale,
  ) => guardApi(() async {
    final r = await _public.post<Map<String, dynamic>>(
      '/auth/oauth/$provider',
      data: {
        'id_token': credential.idToken,
        'nonce': ?credential.nonce,
        'display_name': ?credential.displayName,
        'locale': locale,
      },
    );
    return Session.fromJson(r.data!);
  });

  @override
  Future<Session> refresh(String refreshToken) => guardApi(() async {
    final r = await _public.post<Map<String, dynamic>>(
      '/auth/refresh',
      data: {'refresh_token': refreshToken},
    );
    return Session.fromJson(r.data!);
  });

  @override
  Future<void> logout(String refreshToken) => guardApi(() async {
    await _public.post<void>(
      '/auth/logout',
      data: {'refresh_token': refreshToken},
    );
  });

  @override
  Future<User> me() => guardApi(() async {
    final r = await _authed.get<Map<String, dynamic>>('/me');
    return User.fromJson(r.data!);
  });
}
