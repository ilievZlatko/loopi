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

  /// True after "Continue as guest", for the rest of this launch: guests may
  /// browse. Otherwise only the sign-in screens are open.
  final bool isGuest;
}
