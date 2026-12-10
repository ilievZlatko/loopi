import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { ApiError } from './api-error';
import { ErrorFilter } from './error.filter';

/** Settings shared by the server, the OpenAPI export and the tests. */
export function setUpApp(app: INestApplication): void {
  app.setGlobalPrefix('v1');
  // A profile photo comes as base64 JSON: room for one, with margin.
  (app as NestExpressApplication).useBodyParser('json', { limit: '1mb' });
  app.useGlobalFilters(new ErrorFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      exceptionFactory: () => ApiError.invalidRequest(),
    }),
  );
}
