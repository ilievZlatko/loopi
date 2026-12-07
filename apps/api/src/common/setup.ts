import { INestApplication, ValidationPipe } from '@nestjs/common';

import { ApiError } from './api-error';
import { ErrorFilter } from './error.filter';

/** Settings shared by the server, the OpenAPI export and the tests. */
export function setUpApp(app: INestApplication): void {
  app.setGlobalPrefix('v1');
  app.useGlobalFilters(new ErrorFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      exceptionFactory: () => ApiError.invalidRequest(),
    }),
  );
}
