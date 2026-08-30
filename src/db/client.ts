import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from 'expo-sqlite';

const dbName = process.env.EXPO_PUBLIC_DB_NAME;

if (!dbName) {
  throw new Error("EXPO_PUBLIC_DB_NAME environment variable is not defined.");
}

const expoDb = openDatabaseSync(dbName, { enableChangeListener: true });

export const db = drizzle(expoDb);