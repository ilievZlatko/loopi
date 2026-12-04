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
      state = AsyncData(
        session == null
            // The session ended, for example after a long time away. The
            // user keeps browsing as a guest until something needs sign-in.
            ? const SignedOut(isGuest: true)
            : SignedIn(session.user),
      );
    });
    ref.onDispose(sub.cancel);

    final session = await sessions.restore();
    if (session != null) return SignedIn(session.user);
    return SignedOut(isGuest: await sessions.isGuest());
  }

  /// Emails a sign-in code. Throws ApiException.
  Future<CodeSent> requestCode(String email, String locale) =>
      ref.read(authApiProvider).requestCode(email, locale);

  /// Signs in with a code. Throws ApiException.
  Future<Session> verifyCode(String email, String code, String locale) async {
    final session = await ref
        .read(authApiProvider)
        .verifyCode(email, code, locale);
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

  Future<void> continueAsGuest() async {
    await ref.read(sessionManagerProvider).setGuest();
    state = const AsyncData(SignedOut(isGuest: true));
  }

  /// Signs out here first, then tells the server if it can be reached.
  Future<void> signOut() async {
    final sessions = ref.read(sessionManagerProvider);
    final refreshToken = sessions.current?.refreshToken;
    await sessions.setGuest();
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
