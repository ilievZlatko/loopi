import 'reflect-metadata';

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { AppModule } from './app.module';
import { loadConfig } from './common/config';
import { setUpApp } from './common/setup';
import { createPool, runMigrations } from './database/database';
import { serveApiDocs } from './openapi-document';

async function bootstrap() {
  const config = loadConfig();

  const pool = createPool(config.LOOPI_DATABASE_URL);
  await runMigrations(pool);
  await pool.end();

  const app = await NestFactory.create<NestExpressApplication>(AppModule.forRoot(config), {
    bufferLogs: false,
  });
  if (config.LOOPI_TRUSTED_PROXIES > 0) app.set('trust proxy', config.LOOPI_TRUSTED_PROXIES);
  setUpApp(app);
  app.enableShutdownHooks();
  if (config.LOOPI_API_DOCS === 'on') serveApiDocs(app);

  const [host, port] = splitAddr(config.LOOPI_HTTP_ADDR);
  await app.listen(port, host);
  const logger = new Logger('Loopi');
  logger.log(`API listening on http://${host}:${port}/v1`);
  if (config.LOOPI_API_DOCS === 'on') logger.log(`API docs at http://${host}:${port}/docs`);
}

function splitAddr(addr: string): [string, number] {
  const index = addr.lastIndexOf(':');
  return [addr.slice(0, index) || '127.0.0.1', Number(addr.slice(index + 1))];
}

void bootstrap();
