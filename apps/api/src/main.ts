import 'reflect-metadata';

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { loadConfig } from './common/config';
import { setUpApp } from './common/setup';
import { createPool, runMigrations } from './database/database';

async function bootstrap() {
  const config = loadConfig();

  const pool = createPool(config.LOOPI_DATABASE_URL);
  await runMigrations(pool);
  await pool.end();

  const app = await NestFactory.create(AppModule.forRoot(config), { bufferLogs: false });
  setUpApp(app);
  app.enableShutdownHooks();

  const [host, port] = splitAddr(config.LOOPI_HTTP_ADDR);
  await app.listen(port, host);
  new Logger('Loopi').log(`API listening on http://${host}:${port}/v1`);
}

function splitAddr(addr: string): [string, number] {
  const index = addr.lastIndexOf(':');
  return [addr.slice(0, index) || '127.0.0.1', Number(addr.slice(index + 1))];
}

void bootstrap();
