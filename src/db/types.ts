import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import type * as schema from './schema';

/**
 * One db type for expo-sqlite (app, sync driver) and libsql (tests, async driver).
 * Repositories always `await` their queries, so they work with both.
 */
export type Db = BaseSQLiteDatabase<'sync' | 'async', any, typeof schema>;
