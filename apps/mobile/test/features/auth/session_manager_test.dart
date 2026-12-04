import 'package:flutter_test/flutter_test.dart';
import 'package:loopi/core/api/api_exception.dart';
import 'package:loopi/core/storage/key_value_store.dart';
import 'package:loopi/features/auth/data/session_manager.dart';

import '../../helpers/fakes.dart';

void main() {
  late FakeAuthApi api;
  late MemoryKeyValueStore store;
  late SessionManager sessions;

  setUp(() {
    api = FakeAuthApi();
    store = MemoryKeyValueStore();
    sessions = SessionManager(api: api, store: store);
  });

  test(
    'a saved session survives a restart, without its access token',
    () async {
      await sessions.save(testSession());

      final restored = await SessionManager(api: api, store: store).restore();

      expect(restored?.user.email, 'rider@example.com');
      expect(restored?.refreshToken, 'refresh-1');
      expect(restored?.accessToken, isNull);
    },
  );

  test('the access token stays in memory only', () async {
    await sessions.save(testSession(access: 'secret-access'));
    expect(store.values.values.join(), isNot(contains('secret-access')));
  });

  test('a fresh access token is used without a refresh', () async {
    await sessions.save(testSession(access: 'fresh'));
    expect(await sessions.accessToken(), 'fresh');
    expect(api.refreshCalls, 0);
  });

  test('simultaneous requests share one refresh', () async {
    await sessions.save(
      testSession(expires: DateTime.now().subtract(const Duration(minutes: 1))),
    );

    final tokens = await Future.wait([
      sessions.accessToken(),
      sessions.accessToken(),
      sessions.accessToken(),
    ]);

    expect(api.refreshCalls, 1);
    expect(tokens.toSet(), {'access-1'});
    expect(await store.read('auth.refresh_token'), 'refresh-new');
  });

  test('a rejected refresh token ends the session', () async {
    await sessions.save(testSession(expires: DateTime(2000)));
    api.refreshError = const ApiException('token_invalid', status: 401);
    final ended = expectLater(sessions.changes, emits(isNull));

    expect(await sessions.accessToken(), isNull);
    await ended;
    expect(sessions.current, isNull);
    expect(await store.read('auth.refresh_token'), isNull);
  });

  test('being offline keeps the session', () async {
    await sessions.save(testSession(expires: DateTime(2000)));
    api.refreshError = const ApiException.network();

    await expectLater(sessions.accessToken(), throwsA(isA<ApiException>()));
    expect(sessions.current, isNotNull);
    expect(await store.read('auth.refresh_token'), 'refresh-1');
  });

  test('signing in clears the guest choice', () async {
    await sessions.setGuest();
    await sessions.save(testSession());
    expect(await sessions.isGuest(), isFalse);
  });
}
