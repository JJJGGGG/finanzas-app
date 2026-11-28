import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// Validation lives in src/features/movements/model.ts, the table's owner feature.
export const movements = sqliteTable('movements', {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull(),
  category: text().notNull(),
  amount: real().notNull(),
  date: text().notNull(),
});
