import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const deletemes = sqliteTable('deletemes', {
  id: integer().primaryKey({autoIncrement: true}),
  title: text().notNull(),
});
