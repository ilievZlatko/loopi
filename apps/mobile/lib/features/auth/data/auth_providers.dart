import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/api/api_client.dart';
import '../../../core/providers.dart';
import '../domain/session.dart';
import 'auth_api.dart';
import 'session_manager.dart';
import 'social_sign_in.dart';

/// Client for endpoints that need no sign-in.
final publicDioProvider = Provider<Dio>(
  (ref) => createApiDio(ref.watch(appConfigProvider).apiUrl),
);

/// Client that sends the access token and refreshes it when needed. Features
/// use this one.
final apiDioProvider = Provider<Dio>(
  (ref) => createApiDio(
    ref.watch(appConfigProvider).apiUrl,
    tokens: ref.watch(sessionManagerProvider),
  ),
);

final authApiProvider = Provider<AuthApi>(
  (ref) => DioAuthApi(
    public: ref.watch(publicDioProvider),
    authed: ref.watch(apiDioProvider),
  ),
);

final sessionManagerProvider = Provider<SessionManager>((ref) {
  final manager = SessionManager(
    // The manager refreshes through the public client, never through the
    // client it supplies tokens to.
    api: DioAuthApi(
      public: ref.watch(publicDioProvider),
      authed: ref.watch(publicDioProvider),
    ),
    store: ref.watch(keyValueStoreProvider),
  );
  ref.onDispose(manager.dispose);
  return manager;
});

final socialSignInProvider = Provider<SocialSignIn>(
  (ref) => PlatformSocialSignIn(ref.watch(appConfigProvider)),
);

/// Which sign-in buttons to show. Falls back to email only when the server
/// can't be reached.
final authProvidersProvider = FutureProvider<AuthProviders>((ref) async {
  try {
    return await ref.watch(authApiProvider).providers();
  } on Object {
    return const AuthProviders();
  }
});
