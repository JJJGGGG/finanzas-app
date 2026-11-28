import { db } from '@/db/client';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { useEffect } from 'react';
import migrations from '../../drizzle/migrations';

/** Runs the pending Drizzle migrations on the app database. A failure is logged; the status only says it failed. */
export function useDatabaseMigrations() {
  const { success, error } = useMigrations(db, migrations as any);
  useEffect(() => {
    if (error) console.error('Failed to load Database:', error);
  }, [error]);
  return { success, failed: !!error };
}
