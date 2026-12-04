import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:loopi/app/router.dart';
import 'package:loopi/features/auth/domain/auth_state.dart';

import '../helpers/fakes.dart';

void main() {
  const loading = AsyncLoading<AuthState>();
  const firstLaunch = AsyncData<AuthState>(SignedOut(isGuest: false));
  const guest = AsyncData<AuthState>(SignedOut(isGuest: true));
  const signedIn = AsyncData<AuthState>(SignedIn(testUser));

  final cases = <(String, AsyncValue<AuthState>, String, String?)>[
    ('loading waits on the splash', loading, '/', '/splash'),
    ('loading stays on the splash', loading, '/splash', null),
    ('first launch goes to sign-in', firstLaunch, '/', '/sign-in'),
    (
      'first launch from splash goes to sign-in',
      firstLaunch,
      '/splash',
      '/sign-in',
    ),
    ('first launch may enter a code', firstLaunch, '/sign-in/code', null),
    ('guest leaves the splash for home', guest, '/splash', '/'),
    ('guest may browse', guest, '/', null),
    ('guest may open sign-in', guest, '/sign-in', null),
    ('signed in leaves sign-in', signedIn, '/sign-in/code', '/'),
    ('signed in leaves the splash', signedIn, '/splash', '/'),
    ('signed in may browse', signedIn, '/', null),
    (
      'an unreadable session asks to sign in',
      AsyncError<AuthState>(Exception('x'), StackTrace.empty),
      '/',
      '/sign-in',
    ),
  ];

  for (final (name, auth, location, want) in cases) {
    test(name, () => expect(authRedirect(auth, location), want));
  }
}
