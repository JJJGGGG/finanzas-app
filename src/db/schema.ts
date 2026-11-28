import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// Validation lives in src/features/movements/model.ts, the table's owner feature.
export const movements = sqliteTable('movements', {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull(),
  category: text().notNull(),
  // Whole pesos, always positive; `type` says whether it's an expense or an income.
  amount: integer().notNull(),
  type: text({ enum: ['expense', 'income'] }).notNull(),
  date: text().notNull(),
});
