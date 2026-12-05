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

  Future<void> enterEmail(WidgetTester tester, String email) async {
    await tester.enterText(find.byType(TextFormField), email);
    await tester.tap(find.text('Send me a code'));
    await tester.pumpAndSettle();
  }

  Future<void> enterCode(WidgetTester tester, String code) async {
    await tester.enterText(find.byType(TextField), code);
    // Not pumpAndSettle: a spinner may still be turning.
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
  }

  testWidgets('first launch shows sign-in in English and Bulgarian', (
    tester,
  ) async {
    await pumpLoopi(tester, api: api);
    expect(find.text('Welcome back'), findsOneWidget);
    expect(find.text('Continue as guest'), findsOneWidget);

    await pumpLoopi(tester, api: api, locale: const Locale('bg'));
    expect(find.text('Добре дошли отново'), findsOneWidget);
    expect(find.text('Продължи като гост'), findsOneWidget);
  });

  testWidgets('a malformed email is caught before any request', (tester) async {
    await pumpLoopi(tester, api: api);
    await enterEmail(tester, 'not-an-email');

    expect(find.text('Enter a valid email address.'), findsOneWidget);
    expect(api.requestedCodes, isEmpty);
  });

  testWidgets('email and code sign the user in and greet them', (tester) async {
    api.isNewUser = true;
    final store = MemoryKeyValueStore();
    await pumpLoopi(tester, api: api, store: store);

    await enterEmail(tester, '  Rider@Example.com ');
    expect(api.requestedCodes, ['rider@example.com']);
    expect(find.text('Check your email'), findsOneWidget);
    expect(
      find.text('We sent a 6-digit code to rider@example.com.'),
      findsOneWidget,
    );
    expect(find.text('Send a new code in 1:00'), findsOneWidget);

    await enterCode(tester, '123456');
    await tester.pumpAndSettle();

    expect(find.text('Welcome to Loopi!'), findsOneWidget);
    expect(find.text('Where to?'), findsOneWidget);
    expect(await store.read('auth.refresh_token'), 'refresh-1');
    // Signing in sends no name.
    expect(api.verifiedNames, [null]);
  });

  testWidgets('create account asks for a name and sends it with the code', (
    tester,
  ) async {
    api.isNewUser = true;
    await pumpLoopi(tester, api: api);

    await tester.tap(find.text('Create account').first);
    await tester.pumpAndSettle();
    expect(find.text('Join Loopi'), findsOneWidget);
    expect(find.text('Your name'), findsOneWidget);

    // The button shares the tab's label; it is the last one on screen.
    final submit = find.text('Create account').last;
    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(1), 'ana@example.com');
    await tester.tap(submit);
    await tester.pumpAndSettle();
    expect(find.text('Enter your name.'), findsOneWidget);
    expect(api.requestedCodes, isEmpty);

    await tester.enterText(fields.at(0), '  Ana  ');
    await tester.tap(submit);
    await tester.pumpAndSettle();
    expect(find.text('Check your email'), findsOneWidget);

    await enterCode(tester, '123456');
    await tester.pumpAndSettle();
    expect(api.verifiedNames, ['Ana']);
    expect(find.text('Welcome to Loopi!'), findsOneWidget);
  });

  testWidgets('switching tabs keeps the email and drops the name field', (
    tester,
  ) async {
    await pumpLoopi(tester, api: api);
    await tester.enterText(find.byType(TextFormField), 'ana@example.com');

    await tester.tap(find.text('Create account').first);
    await tester.pumpAndSettle();
    expect(find.byType(TextFormField), findsNWidgets(2));

    await tester.tap(find.text('Sign in'));
    await tester.pumpAndSettle();
    expect(find.byType(TextFormField), findsOneWidget);
    expect(find.text('ana@example.com'), findsOneWidget);
    expect(find.text('Send me a code'), findsOneWidget);
  });

  testWidgets('a wrong code shows an error and clears the boxes', (
    tester,
  ) async {
    await pumpLoopi(tester, api: api);
    await enterEmail(tester, 'rider@example.com');

    await enterCode(tester, '000000');
    await tester.pumpAndSettle();

    expect(
      find.text("That code isn't right. Check it and try again."),
      findsOneWidget,
    );
    expect(
      tester.widget<TextField>(find.byType(TextField)).controller!.text,
      '',
    );
  });

  testWidgets('the resend button appears when the countdown ends', (
    tester,
  ) async {
    await pumpLoopi(tester, api: api);
    await enterEmail(tester, 'rider@example.com');

    await tester.pump(const Duration(seconds: 61));
    await tester.tap(find.text('Send a new code'));
    await tester.pumpAndSettle();

    expect(api.requestedCodes, hasLength(2));
    expect(find.text('We sent a new code.'), findsOneWidget);
  });

  testWidgets('offline shows a clear message', (tester) async {
    api.requestCodeError = const ApiException.network();
    await pumpLoopi(tester, api: api);
    await enterEmail(tester, 'rider@example.com');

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
