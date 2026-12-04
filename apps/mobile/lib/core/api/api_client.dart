import 'package:dio/dio.dart';

import 'api_exception.dart';

/// Supplies access tokens to the API client.
abstract interface class TokenSource {
  /// A valid access token, refreshing it first if needed. Null when signed
  /// out.
  Future<String?> accessToken();

  /// Forces a refresh after the server rejected a token. Null when the
  /// session ended.
  Future<String?> refreshAccessToken();
}

const _connectTimeout = Duration(seconds: 10);
const _receiveTimeout = Duration(seconds: 20);
const _retriedKey = 'loopi.retried';

/// Builds a client for `$apiUrl/v1`. With [tokens], requests carry the
/// access token, and a 401 triggers one refresh and retry.
Dio createApiDio(String apiUrl, {TokenSource? tokens}) {
  final dio = Dio(
    BaseOptions(
      baseUrl: '$apiUrl/v1',
      connectTimeout: _connectTimeout,
      receiveTimeout: _receiveTimeout,
      contentType: Headers.jsonContentType,
      responseType: ResponseType.json,
    ),
  );
  if (tokens != null) dio.interceptors.add(_AuthInterceptor(dio, tokens));
  return dio;
}

class _AuthInterceptor extends Interceptor {
  _AuthInterceptor(this._dio, this._tokens);

  final Dio _dio;
  final TokenSource _tokens;

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    try {
      final token = await _tokens.accessToken();
      if (token != null) options.headers['Authorization'] = 'Bearer $token';
      handler.next(options);
    } on ApiException catch (e) {
      handler.reject(DioException(requestOptions: options, error: e));
    }
  }

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final options = err.requestOptions;
    if (err.response?.statusCode != 401 || options.extra[_retriedKey] == true) {
      return handler.next(err);
    }
    try {
      final token = await _tokens.refreshAccessToken();
      if (token == null) return handler.next(err);
      options.extra[_retriedKey] = true;
      options.headers['Authorization'] = 'Bearer $token';
      handler.resolve(await _dio.fetch<dynamic>(options));
    } on DioException catch (e) {
      handler.next(e);
    } on ApiException {
      handler.next(err);
    }
  }
}

/// Runs [call] and turns Dio failures into [ApiException].
Future<T> guardApi<T>(Future<T> Function() call) async {
  try {
    return await call();
  } on DioException catch (e) {
    if (e.error is ApiException) throw e.error! as ApiException;
    throw ApiException.fromDio(e);
  }
}
