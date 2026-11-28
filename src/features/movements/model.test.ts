import { ZodError } from 'zod';
import {
  ALLOWED_CATEGORIES,
  groupByDate,
  type Movement,
  movementFieldErrors,
  NewMovementSchema,
  parseNewMovement,
} from './model';

const valid = { name: 'Almuerzo', amount: 4500, type: 'expense' as const, category: 'Comida', date: '2026-11-25' };

describe('NewMovementSchema', () => {
  it('accepts a valid movement', () => {
    expect(NewMovementSchema.parse(valid)).toEqual(valid);
  });

  // Text is parsed before saving (parseAmount, normalizeModelAmount), so the schema takes numbers only.
  it.each(['4500', '4.500', '', 0, -0, -4500, -4500.5, NaN, Infinity, null, undefined, true, false, [], ['']])(
    'rejects amount %p',
    (amount) => {
      const result = NewMovementSchema.safeParse({ ...valid, amount });
      expect(result.success).toBe(false);
      expect(result.error?.issues.map((issue) => issue.path)).toContainEqual(['amount']);
    },
  );

  it('rejects names shorter than 2 characters', () => {
    expect(NewMovementSchema.safeParse({ ...valid, name: 'P' }).success).toBe(false);
  });

  it('accepts a 2-character name', () => {
    expect(NewMovementSchema.safeParse({ ...valid, name: 'Té' }).success).toBe(true);
  });

  it.each(ALLOWED_CATEGORIES)('accepts category %s', (category) => {
    expect(NewMovementSchema.safeParse({ ...valid, category }).success).toBe(true);
  });

  it('rejects unknown categories', () => {
    expect(NewMovementSchema.safeParse({ ...valid, category: 'Transporte' }).success).toBe(false);
  });

  it('accepts an income', () => {
    expect(NewMovementSchema.parse({ ...valid, type: 'income' }).type).toBe('income');
  });

  it.each(['gasto', '', undefined])('rejects type %p', (type) => {
    expect(NewMovementSchema.safeParse({ ...valid, type }).success).toBe(false);
  });

  it.each(['25-11-2026', '2026-13-01', 'ayer', ''])('rejects non-ISO date %p', (date) => {
    expect(NewMovementSchema.safeParse({ ...valid, date }).success).toBe(false);
  });
});

describe('movementFieldErrors', () => {
  const errorsFor = (input: object) => {
    const result = NewMovementSchema.safeParse({ ...valid, ...input });
    if (result.success) throw new Error('expected invalid input');
    return movementFieldErrors(result.error);
  };

  it.each([
    [{ name: 'P' }, { name: 'tooShort' }],
    [{ category: 'Nada' }, { category: 'invalid' }],
    [{ date: 'ayer' }, { date: 'invalid' }],
    [{ amount: 0 }, { amount: 'zero' }],
    [{ amount: -4500 }, { amount: 'zero' }],
    [{ amount: 4500.5 }, { amount: 'invalid' }],
    [{ amount: NaN }, { amount: 'invalid' }],
    [{ amount: '4500' }, { amount: 'invalid' }],
  ])('maps %p to %p', (input, codes) => {
    expect(errorsFor(input)).toEqual(codes);
  });

  it('reports every invalid field at once', () => {
    expect(errorsFor({ name: 'P', amount: 0, date: '' })).toEqual({ name: 'tooShort', amount: 'zero', date: 'invalid' });
  });

  it('drops issues on fields the user cannot edit', () => {
    expect(errorsFor({ type: 'gasto' })).toEqual({});
  });
});

describe('parseNewMovement', () => {
  it('returns the validated movement without unknown fields', () => {
    expect(parseNewMovement({ ...valid, id: 999, extra: true })).toEqual(valid);
  });

  it('throws a ZodError naming each invalid field', () => {
    const error = (() => {
      try {
        parseNewMovement({ ...valid, name: 'P', category: 'Nada' });
      } catch (e) {
        return e;
      }
    })();
    expect(error).toBeInstanceOf(ZodError);
    expect((error as ZodError).issues.map((issue) => issue.path[0])).toEqual(['name', 'category']);
  });
});

describe('groupByDate', () => {
  const movement = (id: number, date: string): Movement => ({ ...valid, id, date });

  it('returns no groups for no movements', () => {
    expect(groupByDate([])).toEqual([]);
  });

  it('groups consecutive movements by date, keeping their order', () => {
    const [a, b, c] = [movement(1, '2026-11-20'), movement(3, '2026-11-25'), movement(2, '2026-11-25')];
    expect(groupByDate([a, b, c])).toEqual([
      { date: '2026-11-20', movements: [a] },
      { date: '2026-11-25', movements: [b, c] },
    ]);
  });

  it('starts a new group when a date reappears after another date', () => {
    const [a, b, c] = [movement(1, '2026-11-25'), movement(2, '2026-11-20'), movement(3, '2026-11-25')];
    expect(groupByDate([a, b, c]).map((day) => day.date)).toEqual(['2026-11-25', '2026-11-20', '2026-11-25']);
  });
});
