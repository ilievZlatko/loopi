import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import type { Response } from 'express';

import { ApiError } from './api-error';

const codes: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'invalid_request',
  [HttpStatus.UNAUTHORIZED]: 'unauthorized',
  [HttpStatus.FORBIDDEN]: 'forbidden',
  [HttpStatus.NOT_FOUND]: 'not_found',
  [HttpStatus.METHOD_NOT_ALLOWED]: 'not_found',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'invalid_request',
  [HttpStatus.TOO_MANY_REQUESTS]: 'rate_limited',
};

/** Turns every error into the `{ error: { code, message } }` shape. */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('Errors');

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof ApiError) {
      if (exception.retryAfter !== undefined) {
        res.setHeader('Retry-After', String(exception.retryAfter));
      }
      res.status(exception.getStatus()).json(exception.getResponse());
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      if (exception instanceof ThrottlerException && !res.getHeader('Retry-After')) {
        res.setHeader('Retry-After', '60');
      }
      const code = codes[status] ?? (status >= 500 ? 'internal' : 'invalid_request');
      const message =
        status === HttpStatus.TOO_MANY_REQUESTS
          ? 'Too many tries. Try again later.'
          : status === HttpStatus.NOT_FOUND
            ? 'Not found.'
            : exception.message;
      res.status(status).json({ error: { code, message } });
      return;
    }

    // Log the type and stack only: messages may carry request data.
    this.logger.error(
      exception instanceof Error ? (exception.stack ?? exception.name) : 'Unknown error',
    );
    res
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json({ error: { code: 'internal', message: 'Something went wrong on our side.' } });
  }
}
