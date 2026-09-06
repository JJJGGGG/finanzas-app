import { integer, real, sqliteTable, text, } from 'drizzle-orm/sqlite-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from "zod";

export const ALLOWED_CATEGORIES = [
  "Salud",
  "Comida",
  "Entretención",
  "Otros"
]

export const movements = sqliteTable('movements', {
  id: integer().primaryKey({autoIncrement: true}),
  name: text().notNull(),
  category: text().notNull(),
  amount: real().notNull(),
  date: text().notNull()
});

export const MovementSelectSchema = createSelectSchema(movements);
export const MovementInsertSchema = createInsertSchema(movements, {
  name: z.string().min(4),
  category: z.enum(ALLOWED_CATEGORIES),
  amount: z.preprocess((val) => {
    if (typeof val === 'string') {
      // Elimina todos los puntos "." que se usen como separadores de miles
      return val.replace(/\./g, ''); 
    }
    return val;
  }, z.coerce.number({
    error: "El monto debe ser un número válido",
  })),
  date: z.iso.date()
});