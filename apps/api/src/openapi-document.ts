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

/**
 * Serves Swagger UI at `/docs` and the document at `/docs/openapi.json`.
 * "Try it out" calls the address the page was opened on, so it works on
 * localhost, over the network and through a tunnel alike. Sign in with
 * `POST /v1/auth/login`, then paste the access token under Authorize.
 */
export function serveApiDocs(app: INestApplication): void {
  // A relative server: the page's own address, behind a proxy or a tunnel too.
  const document = { ...createOpenApiDocument(app), servers: [{ url: '/' }] };
  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'docs/openapi.json',
    raw: ['json'],
    customSiteTitle: 'Loopi API',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      tryItOutEnabled: true,
      filter: true,
    },
  });
}
