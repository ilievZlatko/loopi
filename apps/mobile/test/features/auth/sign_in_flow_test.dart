import 'package:flutter_test/flutter_test.dart';
import 'package:loopi/core/api/api_exception.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:loopi/app/app.dart';
import 'package:loopi/core/storage/key_value_store.dart';
import 'package:loopi/features/auth/data/auth_providers.dart';
import 'package:material_ui/material_ui.dart';

import '../../helpers/fakes.dart';

void main() {
  late FakeAuthApi api;

  setUp(() => api = FakeAuthApi());

  MemoryKeyValueStore savedSession() => MemoryKeyValueStore({
    'auth.refresh_token': 'refresh-1',
    'auth.user':
        '{"id":"${testUser.id}","email":"rider@example.com","role":"rider","locale":"en"}',
  });

  Finder field(int i) => find.byType(TextFormField).at(i);

  /// Fills the sign-in form and submits it.
  Future<void> signIn(
    WidgetTester tester,
    String email,
    String password,
  ) async {
    await tester.enterText(field(0), email);
    await tester.enterText(field(1), password);
    await tester.tap(find.widgetWithText(FilledButton, 'Sign in'));
    await tester.pumpAndSettle();
  }

  Future<void> openCreateAccount(WidgetTester tester) async {
    await tester.tap(find.text('Create account').first);
    await tester.pumpAndSettle();
  }

  /// Fills the create-account form (name, email, password) and submits it.
  Future<void> createAccount(
    WidgetTester tester, {
    String name = '',
    required String email,
    required String password,
  }) async {
    await tester.enterText(field(0), name);
    await tester.enterText(field(1), email);
    await tester.enterText(field(2), password);
    await tester.tap(find.widgetWithText(FilledButton, 'Create account'));
    await tester.pumpAndSettle();
  }

  testWidgets('first launch shows sign-in in English and Bulgarian', (
    tester,
  ) async {
    await pumpLoopi(tester, api: api);
    expect(find.text('Welcome back'), findsOneWidget);
    expect(find.text('Password'), findsOneWidget);
    expect(find.text('Continue as guest'), findsOneWidget);

    await pumpLoopi(tester, api: api, locale: const Locale('bg'));
    expect(find.text('Добре дошли отново'), findsOneWidget);
    expect(find.text('Парола'), findsOneWidget);
    expect(find.text('Продължи като гост'), findsOneWidget);
  });

  testWidgets('the form is checked before any request', (tester) async {
    await pumpLoopi(tester, api: api);
    await signIn(tester, 'not-an-email', '');

    expect(find.text('Enter a valid email address.'), findsOneWidget);
    expect(find.text('Enter your password.'), findsOneWidget);
  });

  testWidgets('email and password sign the user in and greet them', (
    tester,
  ) async {
    final store = MemoryKeyValueStore();
    await pumpLoopi(tester, api: api, store: store);

    await signIn(tester, '  Rider@Example.com ', 'correct horse');

    expect(find.text('Welcome back!'), findsOneWidget);
    expect(find.text('Where to?'), findsOneWidget);
    expect(await store.read('auth.refresh_token'), 'refresh-1');
  });

  testWidgets('a wrong password says so and stays on sign-in', (tester) async {
    await pumpLoopi(tester, api: api);
    await signIn(tester, 'rider@example.com', 'wrong horse');

    expect(find.text("That email or password isn't right."), findsOneWidget);
    expect(find.text('Welcome back'), findsOneWidget);
  });

  testWidgets('create account asks for a name and a long enough password', (
    tester,
  ) async {
    await pumpLoopi(tester, api: api);
    await openCreateAccount(tester);
    expect(find.text('Join Loopi'), findsOneWidget);
    expect(find.text('At least 8 characters'), findsOneWidget);

    await createAccount(tester, email: 'ana@example.com', password: 'short');
    expect(find.text('Enter your name.'), findsOneWidget);
    expect(find.text('Use at least 8 characters.'), findsOneWidget);
    expect(api.registered, isEmpty);

    await createAccount(
      tester,
      name: '  Ana  ',
      email: 'ana@example.com',
      password: 'correct horse',
    );
    expect(api.registered, [('ana@example.com', 'Ana')]);
    expect(find.text('Welcome to Loopi!'), findsOneWidget);
    expect(find.text('Where to?'), findsOneWidget);
  });

  testWidgets('an email that has an account says to sign in', (tester) async {
    await pumpLoopi(tester, api: api);
    await openCreateAccount(tester);
    await createAccount(
      tester,
      name: 'Ana',
      email: 'rider@example.com',
      password: 'another horse',
    );

    expect(
      find.text('This email already has an account. Sign in instead.'),
      findsOneWidget,
    );
  });

  testWidgets('switching tabs keeps the email and clears the password', (
    tester,
  ) async {
    await pumpLoopi(tester, api: api);
    await tester.enterText(field(0), 'ana@example.com');
    await tester.enterText(field(1), 'secret pass');

    await openCreateAccount(tester);
    expect(find.byType(TextFormField), findsNWidgets(3));

    await tester.tap(find.text('Sign in').first);
    await tester.pumpAndSettle();
    expect(find.byType(TextFormField), findsNWidgets(2));
    expect(find.text('ana@example.com'), findsOneWidget);
    expect(tester.widget<TextFormField>(field(1)).controller!.text, isEmpty);
  });

  testWidgets('the password can be shown and hidden', (tester) async {
    await pumpLoopi(tester, api: api);
    bool obscured() =>
        tester.widget<TextField>(find.byType(TextField).at(1)).obscureText;

    expect(obscured(), isTrue);
    await tester.tap(find.byTooltip('Show password'));
    await tester.pump();
    expect(obscured(), isFalse);
    await tester.tap(find.byTooltip('Hide password'));
    await tester.pump();
    expect(obscured(), isTrue);
  });

  testWidgets('offline shows a clear message', (tester) async {
    api.loginError = const ApiException.network();
    await pumpLoopi(tester, api: api);
    await signIn(tester, 'rider@example.com', 'correct horse');

    expect(
      find.text("You're offline. Check your connection and try again."),
      findsOneWidget,
    );
  });

  testWidgets('a guest reaches home and can come back to sign in', (
    tester,
  ) async {
    await pumpLoopi(tester, api: api);
    await tester.tap(find.text('Continue as guest'));
    await tester.pumpAndSettle();
    expect(find.text('Where to?'), findsOneWidget);

    await tester.tap(find.text('Me'));
    await tester.pumpAndSettle();
    expect(find.text("You're browsing as a guest"), findsOneWidget);
    await tester.tap(find.text('Sign in'));
    await tester.pumpAndSettle();
    expect(find.text('Welcome back'), findsOneWidget);
    expect(find.text('Continue as guest'), findsNothing);
    expect(find.byTooltip('Close'), findsOneWidget);
  });

  testWidgets('guest mode lasts one launch', (tester) async {
    final store = MemoryKeyValueStore();
    await pumpLoopi(tester, api: api, store: store);
    await tester.tap(find.text('Continue as guest'));
    await tester.pumpAndSettle();
    expect(find.text('Where to?'), findsOneWidget);

    // A fresh app over the same storage, as after a restart.
    await tester.pumpWidget(const SizedBox());
    await pumpLoopi(tester, api: api, store: store);
    expect(find.text('Welcome back'), findsOneWidget);
  });

  testWidgets('a saved session opens straight to home, then signs out', (
    tester,
  ) async {
    final store = savedSession();
    await pumpLoopi(tester, api: api, store: store);
    expect(find.text('Where to?'), findsOneWidget);

    await tester.tap(find.text('Me'));
    await tester.pumpAndSettle();
    expect(find.text('Signed in as rider@example.com'), findsOneWidget);

    await tester.tap(find.text('Sign out'));
    await tester.pumpAndSettle();
    expect(find.text("You're signed out."), findsOneWidget);
    expect(api.loggedOut, ['refresh-1']);
    expect(await store.read('auth.refresh_token'), isNull);
    expect(find.text('Welcome back'), findsOneWidget);
    expect(find.text('Continue as guest'), findsOneWidget);
  });

  testWidgets('a session the server rejects goes back to sign-in', (
    tester,
  ) async {
    await pumpLoopi(tester, api: api, store: savedSession());
    expect(find.text('Where to?'), findsOneWidget);

    api.refreshError = const ApiException('token_invalid', status: 401);
    final container = ProviderScope.containerOf(
      tester.element(find.byType(LoopiApp)),
    );
    // The first API call needs an access token, so it refreshes. Not
    // awaited: the test's fake clock runs it during pumpAndSettle.
    final token = container.read(sessionManagerProvider).accessToken();
    await tester.pumpAndSettle();
    expect(await token, isNull);

    expect(find.text('Welcome back'), findsOneWidget);
  });
}
