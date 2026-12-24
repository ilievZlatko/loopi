import 'reflect-metadata';

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { loadConfig } from './common/config';
import { setUpApp } from './common/setup';
import { createOpenApiDocument } from './openapi-document';

/**
 * Writes `contracts/openapi.json` without a database or a server: `make generate`.
 * Every app's client is generated from it. With `--check` it writes nothing and
 * fails when the file is out of date.
 */
async function main() {
  const config = loadConfig({
    LOOPI_DATABASE_URL: 'postgres://unused/unused',
    LOOPI_AUTH_SECRET: 'x'.repeat(32),
  });
  const app = await NestFactory.create(AppModule.forRoot(config), { logger: false });
  setUpApp(app);
  const document = createOpenApiDocument(app);
  const file = path.join(__dirname, '..', '..', '..', 'contracts', 'openapi.json');
  const text = `${JSON.stringify(document, null, 2)}\n`;
  if (!process.argv.includes('--check')) {
    writeFileSync(file, text);
  } else if (readFileSync(file, 'utf8') !== text) {
    console.error("contracts/openapi.json differs from the code. Run 'make generate' and commit.");
    process.exitCode = 1;
  }
  await app.close();
}

void main();
