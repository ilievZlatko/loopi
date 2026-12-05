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

/// An AuthApi whose answers each test sets.
class FakeAuthApi implements AuthApi {
  /// The code that verifies; any other gets code_invalid.
  String validCode = '123456';
  Object? requestCodeError;
  Object? refreshError;
  Session Function(String refreshToken)? onRefresh;
  bool isNewUser = false;

  final requestedCodes = <String>[];
  final loggedOut = <String>[];
  int refreshCalls = 0;

  @override
  Future<AuthProviders> providers() async => const AuthProviders();

  @override
  Future<CodeSent> requestCode(String email, String locale) async {
    if (requestCodeError != null) throw requestCodeError!;
    requestedCodes.add(email);
    return const CodeSent(
      resendAfter: Duration(seconds: 60),
      expiresIn: Duration(minutes: 10),
    );
  }

  /// The name sent with each verified code (null when none was sent).
  final verifiedNames = <String?>[];

  @override
  Future<Session> verifyCode(
    String email,
    String code,
    String locale, {
    String? displayName,
  }) async {
    if (code != validCode) {
      throw const ApiException('code_invalid', status: 401);
    }
    verifiedNames.add(displayName);
    return testSession(isNewUser: isNewUser);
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
