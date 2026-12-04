import 'user.dart';

/// Whether someone is signed in.
sealed class AuthState {
  const AuthState();
}

class SignedIn extends AuthState {
  const SignedIn(this.user);
  final User user;
}

class SignedOut extends AuthState {
  const SignedOut({required this.isGuest});

  /// True once the user chose "Continue as guest" (or signed out), so the
  /// sign-in screen is not forced on them again.
  final bool isGuest;
}
