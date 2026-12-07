import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * An error the client should see. The body is always
 * `{ "error": { "code", "message" } }`; clients act on the code.
 */
export class ApiError extends HttpException {
  constructor(
    status: HttpStatus,
    readonly code: string,
    message: string,
    /** Seconds to wait, sent as `Retry-After`. */
    readonly retryAfter?: number,
  ) {
    super({ error: { code, message } }, status);
  }

  static invalidRequest(message = 'The request is missing a field or has a malformed one.') {
    return new ApiError(HttpStatus.BAD_REQUEST, 'invalid_request', message);
  }

  static unauthorized(message = 'Sign in again.') {
    return new ApiError(HttpStatus.UNAUTHORIZED, 'unauthorized', message);
  }

  static rateLimited(retryAfterSeconds: number, message = 'Too many tries. Try again later.') {
    return new ApiError(
      HttpStatus.TOO_MANY_REQUESTS,
      'rate_limited',
      message,
      Math.max(1, Math.ceil(retryAfterSeconds)),
    );
  }
}
