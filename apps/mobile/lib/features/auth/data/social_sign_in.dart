import 'dart:convert';
import 'dart:io' show Platform;
import 'dart:math';

import 'package:crypto/crypto.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:sign_in_with_apple/sign_in_with_apple.dart';

import '../../../core/config/app_config.dart';
import 'auth_api.dart';

/// The platform sign-in sheets. Each returns null when the user cancels.
abstract interface class SocialSignIn {
  /// Google is set up in this build.
  bool get googleAvailable;

  /// Apple is offered on iOS only; Android would need a web redirect server.
  bool get appleAvailable;

  Future<ProviderCredential?> google();
  Future<ProviderCredential?> apple();
  Future<void> signOut();
}

/// Thrown when a sheet fails for a reason other than the user cancelling.
class SocialSignInException implements Exception {
  const SocialSignInException(this.cause);
  final Object cause;

  @override
  String toString() => 'SocialSignInException($cause)';
}

class PlatformSocialSignIn implements SocialSignIn {
  PlatformSocialSignIn(this._config);

  final AppConfig _config;
  Future<void>? _googleReady;

  @override
  bool get googleAvailable => Platform.isIOS
      ? _config.googleIosClientId.isNotEmpty
      : _config.googleServerClientId.isNotEmpty;

  @override
  bool get appleAvailable => Platform.isIOS;

  @override
  Future<ProviderCredential?> google() async {
    try {
      await (_googleReady ??= GoogleSignIn.instance.initialize(
        clientId: Platform.isIOS ? _config.googleIosClientId : null,
        serverClientId: _config.googleServerClientId.isEmpty
            ? null
            : _config.googleServerClientId,
      ));
      final account = await GoogleSignIn.instance.authenticate();
      final idToken = account.authentication.idToken;
      if (idToken == null) {
        throw const SocialSignInException('Google returned no ID token');
      }
      return ProviderCredential(idToken: idToken);
    } on GoogleSignInException catch (e) {
      if (e.code == GoogleSignInExceptionCode.canceled) return null;
      throw SocialSignInException(e);
    }
  }

  @override
  Future<ProviderCredential?> apple() async {
    // Apple puts the SHA-256 of the nonce in the token; the server gets the
    // raw nonce and checks that they match.
    final nonce = _randomNonce();
    try {
      final credential = await SignInWithApple.getAppleIDCredential(
        scopes: [
          AppleIDAuthorizationScopes.email,
          AppleIDAuthorizationScopes.fullName,
        ],
        nonce: sha256.convert(utf8.encode(nonce)).toString(),
      );
      final idToken = credential.identityToken;
      if (idToken == null) {
        throw const SocialSignInException('Apple returned no identity token');
      }
      final name = [
        credential.givenName,
        credential.familyName,
      ].whereType<String>().where((p) => p.trim().isNotEmpty).join(' ');
      return ProviderCredential(
        idToken: idToken,
        nonce: nonce,
        displayName: name.isEmpty ? null : name,
      );
    } on SignInWithAppleAuthorizationException catch (e) {
      if (e.code == AuthorizationErrorCode.canceled) return null;
      throw SocialSignInException(e);
    }
  }

  @override
  Future<void> signOut() async {
    if (_googleReady != null) await GoogleSignIn.instance.signOut();
  }

  static String _randomNonce() {
    final random = Random.secure();
    final bytes = List<int>.generate(32, (_) => random.nextInt(256));
    return base64UrlEncode(bytes).replaceAll('=', '');
  }
}
