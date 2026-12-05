import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/auth_api.dart';
import '../data/auth_providers.dart';
import '../domain/auth_state.dart';
import '../domain/session.dart';

/// The app-wide sign-in state, and the actions that change it.
final authControllerProvider = AsyncNotifierProvider<AuthController, AuthState>(
  AuthController.new,
);

class AuthController extends AsyncNotifier<AuthState> {
  @override
  Future<AuthState> build() async {
    final sessions = ref.watch(sessionManagerProvider);
    final sub = sessions.changes.listen((session) {
      // A session that ends (sign-out, or the server rejecting it after a
      // long time away) goes back to the sign-in screen.
      state = AsyncData(
        session == null
            ? const SignedOut(isGuest: false)
            : SignedIn(session.user),
      );
    });
    ref.onDispose(sub.cancel);

    final session = await sessions.restore();
    if (session != null) return SignedIn(session.user);
    // Guest mode is not saved: each launch without a session starts at
    // sign-in.
    return const SignedOut(isGuest: false);
  }

  /// Creates an account and signs it in. Throws ApiException.
  Future<Session> register(
    String email,
    String password,
    String locale, {
    String? displayName,
  }) async {
    final session = await ref
        .read(authApiProvider)
        .register(email, password, locale, displayName: displayName);
    await ref.read(sessionManagerProvider).save(session);
    return session;
  }

  /// Signs in with an email and a password. Throws ApiException.
  Future<Session> login(String email, String password) async {
    final session = await ref.read(authApiProvider).login(email, password);
    await ref.read(sessionManagerProvider).save(session);
    return session;
  }

  /// Signs in with Google. Returns null when the user cancels. Throws
  /// ApiException or SocialSignInException.
  Future<Session?> signInWithGoogle(String locale) =>
      _withProvider('google', ref.read(socialSignInProvider).google, locale);

  /// Signs in with Apple. Returns null when the user cancels.
  Future<Session?> signInWithApple(String locale) =>
      _withProvider('apple', ref.read(socialSignInProvider).apple, locale);

  Future<Session?> _withProvider(
    String provider,
    Future<ProviderCredential?> Function() sheet,
    String locale,
  ) async {
    final credential = await sheet();
    if (credential == null) return null;
    final session = await ref
        .read(authApiProvider)
        .signInWithProvider(provider, credential, locale);
    await ref.read(sessionManagerProvider).save(session);
    return session;
  }

  /// Lets the user browse without an account until the app is closed.
  void continueAsGuest() => state = const AsyncData(SignedOut(isGuest: true));

  /// Signs out here first, then tells the server if it can be reached.
  Future<void> signOut() async {
    final sessions = ref.read(sessionManagerProvider);
    final refreshToken = sessions.current?.refreshToken;
    await sessions.clear();
    try {
      await ref.read(socialSignInProvider).signOut();
      if (refreshToken != null) {
        await ref.read(authApiProvider).logout(refreshToken);
      }
    } on Object {
      // Offline or already ended: the local sign-out is what matters.
    }
  }
}
