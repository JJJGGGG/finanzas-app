import { z } from 'zod';

export const ALLOWED_CATEGORIES = ['Salud', 'Comida', 'Entretención', 'Otros'];

export const MOVEMENT_TYPES = ['expense', 'income'] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];

/** A saved income or expense. `amount` is positive whole pesos; `type` says which it is. `date` is YYYY-MM-DD. */
export type Movement = {
  id: number;
  name: string;
  category: string;
  amount: number;
  type: MovementType;
  date: string;
};

export type NewMovement = Omit<Movement, 'id'>;

/** Movements of one day, for lists grouped by date. */
export type MovementDay = { date: string; movements: Movement[] };

const AMOUNT_ERROR = 'El monto debe ser un número válido';

export const NewMovementSchema = z.object({
  name: z.string().min(2),
  category: z.enum(ALLOWED_CATEGORIES),
  // Whole pesos as a number: text is parsed before it gets here (parseAmount, normalizeModelAmount).
  amount: z
    .number({ error: AMOUNT_ERROR })
    .int({ error: AMOUNT_ERROR })
    .positive({ error: AMOUNT_ERROR }),
  type: z.enum(MOVEMENT_TYPES),
  date: z.iso.date(),
});

/** Validates input as a new movement and drops unknown fields. Throws a ZodError listing the invalid fields. */
export function parseNewMovement(input: unknown): NewMovement {
  return NewMovementSchema.parse(input);
}

/** Groups consecutive movements with the same date, keeping their order (a date that reappears starts a new group). */
export function groupByDate(movements: Movement[]): MovementDay[] {
  const days: MovementDay[] = [];
  for (const movement of movements) {
    const last = days[days.length - 1];
    if (last && last.date === movement.date) last.movements.push(movement);
    else days.push({ date: movement.date, movements: [movement] });
  }
  return days;
}
