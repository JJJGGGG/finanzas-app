import type { AmountError } from '@/domain/money';
import { z, type ZodError } from 'zod';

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

export const NewMovementSchema = z.object({
  name: z.string().min(2),
  category: z.enum(ALLOWED_CATEGORIES),
  // Whole pesos as a number: text is parsed before it gets here (parseAmount, normalizeModelAmount).
  amount: z.number().int().positive(),
  type: z.enum(MOVEMENT_TYPES),
  date: z.iso.date(),
});

/** Validates input as a new movement and drops unknown fields. Throws a ZodError listing the invalid fields. */
export function parseNewMovement(input: unknown): NewMovement {
  return NewMovementSchema.parse(input);
}

/** Why each user-editable field failed validation, as codes the UI translates. */
export type MovementFieldErrors = {
  name?: 'tooShort';
  category?: 'invalid';
  amount?: AmountError;
  date?: 'invalid';
};

type Issue = ZodError['issues'][number];

// The code depends only on the field (and, for the amount, on the rule). Type issues can't reach the user on the
// other fields: the card's form holds strings, and the date and category come from the picker and the chips.
const FIELD_ERROR_CODE = {
  name: () => 'tooShort',
  category: () => 'invalid',
  amount: (issue) => (issue.code === 'too_small' ? 'zero' : 'invalid'),
  date: () => 'invalid',
} satisfies { [F in keyof MovementFieldErrors]-?: (issue: Issue) => MovementFieldErrors[F] };

const isEditableField = (field: unknown): field is keyof MovementFieldErrors =>
  typeof field === 'string' && Object.hasOwn(FIELD_ERROR_CODE, field);

/** The first error code per user-editable field in a validation error; issues on other paths (such as `type`) are dropped. */
export function movementFieldErrors(error: ZodError): MovementFieldErrors {
  let errors: MovementFieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (!isEditableField(field) || errors[field]) continue;
    errors = { ...errors, [field]: FIELD_ERROR_CODE[field](issue) };
  }
  return errors;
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
