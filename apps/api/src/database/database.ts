import path from 'node:path';

import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';

import * as schema from './schema';

export type Database = NodePgDatabase<typeof schema>;

export const DATABASE = Symbol('DATABASE');
export const POOL = Symbol('POOL');

export function createPool(url: string): Pool {
  return new Pool({ connectionString: url, max: 10 });
}

export function createDatabase(pool: Pool): Database {
  return drizzle(pool, { schema });
}

/** The SQL migrations from `pnpm db:generate`, next to `src` and `dist`. */
export const migrationsFolder = path.join(__dirname, '..', '..', 'drizzle');

/** Applies the migrations that haven't run yet. Safe on every start. */
export async function runMigrations(pool: Pool): Promise<void> {
  await migrate(drizzle(pool), { migrationsFolder });
}
