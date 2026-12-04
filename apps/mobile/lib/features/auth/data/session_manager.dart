import 'dart:async';
import 'dart:convert';

import '../../../core/api/api_client.dart';
import '../../../core/api/api_exception.dart';
import '../../../core/storage/key_value_store.dart';
import '../domain/session.dart';
import '../domain/user.dart';
import 'auth_api.dart';

/// Keeps the session: the refresh token and user in secure storage, the
/// access token in memory. Refreshes run one at a time, however many
/// requests need a token.
class SessionManager implements TokenSource {
  SessionManager({
    required this._api,
    required this._store,
    DateTime Function()? now,
  }) : _now = now ?? DateTime.now;

  static const _refreshTokenKey = 'auth.refresh_token';
  static const _userKey = 'auth.user';
  static const _guestKey = 'auth.guest';

  final AuthApi _api;
  final KeyValueStore _store;
  final DateTime Function() _now;

  Session? _session;
  Future<Session?>? _refreshing;
  final _changes = StreamController<Session?>.broadcast();

  /// Emits the new session after sign-in, and null when it ends, including
  /// when the server rejects the refresh token.
  Stream<Session?> get changes => _changes.stream;

  Session? get current => _session;

  /// Loads a saved session. It works offline: the access token is fetched
  /// on the first API call.
  Future<Session?> restore() async {
    final refreshToken = await _store.read(_refreshTokenKey);
    final userJson = await _store.read(_userKey);
    if (refreshToken == null || userJson == null) return null;
    try {
      final user = User.fromJson(jsonDecode(userJson) as Map<String, dynamic>);
      return _session = Session(user: user, refreshToken: refreshToken);
    } on FormatException {
      await _forget();
      return null;
    }
  }

  Future<void> save(Session session) async {
    _session = session;
    await _store.write(_refreshTokenKey, session.refreshToken);
    await _store.write(_userKey, jsonEncode(session.user.toJson()));
    await _store.delete(_guestKey);
    _changes.add(session);
  }

  /// Ends the session locally. The caller tells the server, if it can.
  Future<void> clear() async {
    await _forget();
    _changes.add(null);
  }

  Future<bool> isGuest() async => await _store.read(_guestKey) == 'true';

  Future<void> setGuest() => _store.write(_guestKey, 'true');

  @override
  Future<String?> accessToken() async {
    final session = _session;
    if (session == null) return null;
    if (session.hasFreshAccessToken(_now())) return session.accessToken;
    return (await _refresh())?.accessToken;
  }

  @override
  Future<String?> refreshAccessToken() async => (await _refresh())?.accessToken;

  Future<Session?> _refresh() =>
      _refreshing ??= _doRefresh().whenComplete(() => _refreshing = null);

  Future<Session?> _doRefresh() async {
    final session = _session;
    if (session == null) return null;
    try {
      final fresh = await _api.refresh(session.refreshToken);
      await save(fresh);
      return fresh;
    } on ApiException catch (e) {
      // Offline: keep the session and let the caller show the error.
      if (e.isNetwork) rethrow;
      if (e.status == 401) {
        await clear();
        return null;
      }
      rethrow;
    }
  }

  Future<void> _forget() async {
    _session = null;
    await _store.delete(_refreshTokenKey);
    await _store.delete(_userKey);
  }

  Future<void> dispose() => _changes.close();
}
