import { ReactNode } from "react";
import InitialLoadingBar from "./initial-loading-bar";

import { db } from '@/db/client';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { Text, View } from "react-native";
import migrations from '../../../drizzle/migrations';

type InitialSetupMigrationsWrapperProps = {
  children: ReactNode
}

export default function InitialSetupMigrationsWrapper({children}: InitialSetupMigrationsWrapperProps) {
  const { success, error: migrationsError } = useMigrations(db, migrations as any);

  if(migrationsError !== undefined) return <View><Text>{JSON.stringify(migrationsError)}</Text></View>

  if(!success) {
    return <InitialLoadingBar state="Updating database..." percentage={50} />
  }

  return children;
}