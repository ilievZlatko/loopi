import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import { Pool } from 'pg';

import { CONFIG, type Config } from '../common/config';
import { createDatabase, createPool, DATABASE, POOL } from './database';

@Global()
@Module({
  providers: [
    {
      provide: POOL,
      inject: [CONFIG],
      useFactory: (c: Config) => createPool(c.LOOPI_DATABASE_URL),
    },
    { provide: DATABASE, inject: [POOL], useFactory: createDatabase },
  ],
  exports: [DATABASE, POOL],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(POOL) private readonly pool: Pool) {}

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
