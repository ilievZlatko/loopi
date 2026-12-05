import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../features/auth/domain/auth_state.dart';
import '../features/auth/presentation/auth_controller.dart';
import '../features/auth/presentation/code_screen.dart';
import '../features/auth/presentation/sign_in_screen.dart';
import '../features/explore/presentation/explore_screen.dart';
import '../features/lines/presentation/lines_screen.dart';
import '../features/me/presentation/me_screen.dart';
import '../features/tickets/presentation/tickets_screen.dart';
import 'home_shell.dart';
import 'splash_screen.dart';

final routerProvider = Provider<GoRouter>((ref) {
  // Re-runs the redirect whenever the sign-in state changes.
  final authChanged = ValueNotifier(0);
  ref.listen(authControllerProvider, (_, _) => authChanged.value++);

  final router = GoRouter(
    initialLocation: SplashScreen.path,
    refreshListenable: authChanged,
    redirect: (context, state) =>
        authRedirect(ref.read(authControllerProvider), state.matchedLocation),
    routes: [
      GoRoute(
        path: SplashScreen.path,
        builder: (context, state) => const SplashScreen(),
      ),
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => HomeShell(shell: shell),
        branches: [
          for (final (path, screen) in const [
            (ExploreScreen.path, ExploreScreen()),
            (LinesScreen.path, LinesScreen()),
            (TicketsScreen.path, TicketsScreen()),
            (MeScreen.path, MeScreen()),
          ])
            StatefulShellBranch(
              routes: [
                GoRoute(path: path, builder: (context, state) => screen),
              ],
            ),
        ],
      ),
      GoRoute(
        path: SignInScreen.path,
        builder: (context, state) => const SignInScreen(),
        routes: [
          GoRoute(
            path: 'code',
            redirect: (context, state) =>
                state.uri.queryParameters['email'] == null
                ? SignInScreen.path
                : null,
            builder: (context, state) {
              final query = state.uri.queryParameters;
              return CodeScreen(
                email: query['email']!,
                displayName: query['name'],
                resendAfter: Duration(
                  seconds: int.tryParse(query['resend'] ?? '') ?? 60,
                ),
              );
            },
          ),
        ],
      ),
    ],
  );
  ref.onDispose(() {
    router.dispose();
    authChanged.dispose();
  });
  return router;
});

/// Where the app may go for a sign-in state:
/// - while the saved session loads, only the splash screen;
/// - signed in, anywhere but the sign-in screens;
/// - signed out (no session, or it ended), only the sign-in screens;
/// - guests (for this launch only), anywhere.
@visibleForTesting
String? authRedirect(AsyncValue<AuthState> auth, String location) {
  final onSplash = location == SplashScreen.path;
  final onSignIn = location.startsWith(SignInScreen.path);
  final state = auth.value;

  if (state == null && auth.isLoading) {
    return onSplash ? null : SplashScreen.path;
  }
  return switch (state) {
    SignedIn() => onSplash || onSignIn ? '/' : null,
    SignedOut(isGuest: true) => onSplash ? '/' : null,
    // No saved session, or the session ended.
    SignedOut(isGuest: false) || null => onSignIn ? null : SignInScreen.path,
  };
}
