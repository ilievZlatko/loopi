import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:loopi/app/app.dart';
import 'package:loopi/core/api/api_exception.dart';
import 'package:loopi/core/clock.dart';
import 'package:loopi/core/providers.dart';
import 'package:loopi/core/storage/key_value_store.dart';
import 'package:loopi/features/auth/data/auth_api.dart';
import 'package:loopi/features/auth/data/auth_providers.dart';
import 'package:loopi/features/auth/data/session_manager.dart';
import 'package:loopi/features/auth/data/social_sign_in.dart';
import 'package:loopi/features/auth/domain/session.dart';
import 'package:loopi/features/auth/domain/user.dart';
import 'package:loopi/features/explore/data/location.dart';
import 'package:loopi/features/explore/domain/departure.dart';
import 'package:material_ui/material_ui.dart';

const testUser = User(
  id: '0193a9f0-0000-7000-8000-000000000001',
  email: 'rider@example.com',
  role: 'rider',
  locale: 'en',
);

Session testSession({
  String access = 'access-1',
  String refresh = 'refresh-1',
  bool isNewUser = false,
  DateTime? expires,
}) => Session(
  user: testUser,
  accessToken: access,
  accessExpiresAt: expires ?? DateTime.now().add(const Duration(minutes: 15)),
  refreshToken: refresh,
  isNewUser: isNewUser,
);

/// An AuthApi whose answers each test sets. It knows one account per email,
/// with the password it was registered with.
class FakeAuthApi implements AuthApi {
  /// Accounts that already exist: email to password.
  final accounts = <String, String>{'rider@example.com': 'correct horse'};
  Object? loginError;
  Object? refreshError;
  Session Function(String refreshToken)? onRefresh;

  /// Each registration: email and the name sent with it.
  final registered = <(String, String?)>[];
  final loggedOut = <String>[];
  int refreshCalls = 0;

  @override
  Future<AuthProviders> providers() async => const AuthProviders();

  @override
  Future<Session> register(
    String email,
    String password,
    String locale, {
    String? displayName,
  }) async {
    if (accounts.containsKey(email)) {
      throw const ApiException('email_taken', status: 409);
    }
    accounts[email] = password;
    registered.add((email, displayName));
    return testSession(isNewUser: true);
  }

  @override
  Future<Session> login(String email, String password) async {
    if (loginError != null) throw loginError!;
    if (accounts[email] != password) {
      throw const ApiException('invalid_credentials', status: 401);
    }
    return testSession();
  }

  @override
  Future<Session> signInWithProvider(
    String provider,
    ProviderCredential credential,
    String locale,
  ) async => testSession();

  @override
  Future<Session> refresh(String refreshToken) async {
    refreshCalls++;
    // Let simultaneous callers pile up, as they would on a real network.
    await Future<void>.delayed(Duration.zero);
    if (refreshError != null) throw refreshError!;
    return onRefresh?.call(refreshToken) ??
        testSession(access: 'access-$refreshCalls', refresh: 'refresh-new');
  }

  @override
  Future<void> logout(String refreshToken) async => loggedOut.add(refreshToken);

  @override
  Future<User> me() async => testUser;
}

class FakeSocialSignIn implements SocialSignIn {
  @override
  bool get appleAvailable => false;

  @override
  bool get googleAvailable => false;

  @override
  Future<ProviderCredential?> apple() async => null;

  @override
  Future<ProviderCredential?> google() async => null;

  @override
  Future<void> signOut() async {}
}

/// A fixed time for tests: 10:00:30 UTC.
final testNow = DateTime.utc(2026, 12, 4, 10, 0, 30);

/// The Cathedral sample stop, as a rider standing next to it.
const nearCathedral = GeoPoint(43.2050, 27.9100);

/// A LocationService whose answers each test sets.
class FakeLocationService implements LocationService {
  LocationAccess accessNow = LocationAccess.denied;

  /// What the system prompt answers.
  LocationAccess afterRequest = LocationAccess.granted;
  GeoPoint position = nearCathedral;
  Object? error;

  int requests = 0;
  int appSettingsOpened = 0;
  int locationSettingsOpened = 0;

  @override
  Future<LocationAccess> access() async => accessNow;

  @override
  Future<LocationAccess> requestAccess() async {
    requests++;
    return accessNow = afterRequest;
  }

  @override
  Future<GeoPoint> current() async {
    if (error != null) throw error!;
    return position;
  }

  @override
  Future<void> openAppSettings() async => appSettingsOpened++;

  @override
  Future<void> openLocationSettings() async => locationSettingsOpened++;
}

/// Pumps the whole app with fakes in place of the network, storage, location
/// and clock.
Future<void> pumpLoopi(
  WidgetTester tester, {
  required FakeAuthApi api,
  MemoryKeyValueStore? store,
  FakeLocationService? location,
  Locale locale = const Locale('en'),
}) async {
  // A phone-sized screen (iPhone 15), rather than the 800x600 default.
  tester.view
    ..physicalSize = const Size(1179, 2556)
    ..devicePixelRatio = 3;
  addTearDown(tester.view.reset);
  final kv = store ?? MemoryKeyValueStore();
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        keyValueStoreProvider.overrideWithValue(kv),
        authApiProvider.overrideWithValue(api),
        sessionManagerProvider.overrideWithValue(
          SessionManager(api: api, store: kv),
        ),
        socialSignInProvider.overrideWithValue(FakeSocialSignIn()),
        authProvidersProvider.overrideWith(
          (ref) async => const AuthProviders(),
        ),
        locationServiceProvider.overrideWithValue(
          location ?? FakeLocationService(),
        ),
        clockProvider.overrideWithValue(() => testNow),
        nowProvider.overrideWith((ref) => Stream.value(testNow)),
      ],
      child: LoopiApp(locale: locale),
    ),
  );
  await tester.pumpAndSettle();
}
