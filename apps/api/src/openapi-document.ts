import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/** The OpenAPI document, made from the controllers and DTOs. */
export function createOpenApiDocument(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Loopi API')
    .setDescription(
      'Errors have the shape `{ "error": { "code", "message" } }`; clients act on the code.',
    )
    .setVersion('0.3.0')
    .addServer('http://localhost:8080')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' })
    .build();
  return SwaggerModule.createDocument(app, config, {
    operationIdFactory: (_controller, method) => method,
  });
}
