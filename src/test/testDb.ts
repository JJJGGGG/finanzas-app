import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { resolve } from 'path';
import * as schema from '../db/schema';
import type { Db } from '../db/types';

/** Real in-memory SQLite with the app's migrations, for repository tests. */
export async function createTestDb(): Promise<Db> {
  const db = drizzle(createClient({ url: ':memory:' }), { schema });
  await migrate(db, { migrationsFolder: resolve(__dirname, '../../drizzle') });
  return db;
}
