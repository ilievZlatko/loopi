import 'reflect-metadata';

import { writeFileSync } from 'node:fs';
import path from 'node:path';

import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { loadConfig } from './common/config';
import { setUpApp } from './common/setup';
import { createOpenApiDocument } from './openapi-document';

/**
 * Writes `openapi.json` without a database or a server: `pnpm openapi`.
 * The app's typed client is generated from it.
 */
async function main() {
  const config = loadConfig({
    LOOPI_DATABASE_URL: 'postgres://unused/unused',
    LOOPI_AUTH_SECRET: 'x'.repeat(32),
  });
  const app = await NestFactory.create(AppModule.forRoot(config), { logger: false });
  setUpApp(app);
  const document = createOpenApiDocument(app);
  const file = path.join(__dirname, '..', 'openapi.json');
  writeFileSync(file, `${JSON.stringify(document, null, 2)}\n`);
  await app.close();
}

void main();
