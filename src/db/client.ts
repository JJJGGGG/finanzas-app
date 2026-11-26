import { DB_NAME } from "@/config/app-config";
import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from 'expo-sqlite';

const expoDb = openDatabaseSync(DB_NAME, { enableChangeListener: true });

export const db = drizzle(expoDb);
