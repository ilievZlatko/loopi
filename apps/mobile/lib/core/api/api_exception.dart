import 'package:dio/dio.dart';

/// An API failure, reduced to what the app needs to react to it.
class ApiException implements Exception {
  const ApiException(this.code, {this.status, this.retryAfter, this.message});

  /// No answer from the server: offline, timed out or unreachable.
  const ApiException.network() : this(networkCode);

  static const networkCode = 'network';

  /// The `error.code` from the API, or [networkCode].
  final String code;
  final int? status;

  /// From the Retry-After header of a 429.
  final Duration? retryAfter;

  /// The server's English message, for logs only. Show localised text.
  final String? message;

  bool get isNetwork => code == networkCode;

  factory ApiException.fromDio(DioException e) {
    final response = e.response;
    if (response == null) return const ApiException.network();

    var code = 'unknown';
    String? message;
    final data = response.data;
    if (data is Map && data['error'] is Map) {
      final error = data['error'] as Map;
      code = error['code'] as String? ?? code;
      message = error['message'] as String?;
    }
    final seconds = int.tryParse(response.headers.value('retry-after') ?? '');
    return ApiException(
      code,
      status: response.statusCode,
      retryAfter: seconds == null ? null : Duration(seconds: seconds),
      message: message,
    );
  }

  @override
  String toString() => 'ApiException($code, status: $status)';
}
