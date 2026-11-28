import { db } from '@/db/client';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import migrations from '../../drizzle/migrations';

/** Runs the pending Drizzle migrations on the app database. */
export function useDatabaseMigrations() {
  return useMigrations(db, migrations as any);
}
