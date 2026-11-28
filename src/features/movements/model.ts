import { z } from 'zod';

export const ALLOWED_CATEGORIES = ['Salud', 'Comida', 'Entretención', 'Otros'];

/** A saved income or expense. Expenses have negative amounts; `date` is YYYY-MM-DD. */
export type Movement = {
  id: number;
  name: string;
  category: string;
  amount: number;
  date: string;
};

export type NewMovement = Omit<Movement, 'id'>;

/** Movements of one day, for lists grouped by date. */
export type MovementDay = { date: string; movements: Movement[] };

/** Removes the thousands dots of a text amount ("4.500" → "4500"); other values pass through. */
export function stripThousandsDots(value: unknown): unknown {
  return typeof value === 'string' ? value.replace(/\./g, '') : value;
}

/** Turns null and blank text into undefined, so z.coerce.number rejects them instead of coercing them to 0. */
export function blankToUndefined(value: unknown): unknown {
  if (value === null) return undefined;
  if (typeof value === 'string' && value.trim() === '') return undefined;
  return value;
}

export const NewMovementSchema = z.object({
  name: z.string().min(2),
  category: z.enum(ALLOWED_CATEGORIES),
  amount: z.preprocess(
    (value) => blankToUndefined(stripThousandsDots(value)),
    z.coerce.number({ error: 'El monto debe ser un número válido' }),
  ),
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
