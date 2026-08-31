import { ReactNode } from "react";
import InitialLoadingBar from "./initial-loading-bar";

import { db } from '@/db/client';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import migrations from '../../../drizzle/migrations';

type InitialSetupMigrationsWrapperProps = {
  children: ReactNode
}

export default function InitialSetupMigrationsWrapper({children}: InitialSetupMigrationsWrapperProps) {
  const { success, error: migrationsError } = useMigrations(db, migrations as any);

  if(!success) {
    return <InitialLoadingBar state="Updating database..." percentage={50} />
  }

  return children;
}