import { ZodError } from 'zod';
import {
  ALLOWED_CATEGORIES,
  blankToUndefined,
  groupByDate,
  type Movement,
  NewMovementSchema,
  parseNewMovement,
  stripThousandsDots,
} from './model';

const valid = { name: 'Almuerzo', amount: -4500, category: 'Comida', date: '2026-11-25' };

describe('stripThousandsDots', () => {
  it('removes every dot from a text amount', () => {
    expect(stripThousandsDots('-1.234.500')).toBe('-1234500');
  });

  it('passes other values through', () => {
    expect(stripThousandsDots(4500.5)).toBe(4500.5);
    expect(stripThousandsDots(null)).toBeNull();
  });
});

describe('blankToUndefined', () => {
  it.each([null, '', '   ', '\t'])('turns %p into undefined', (value) => {
    expect(blankToUndefined(value)).toBeUndefined();
  });

  it.each(['4500', ' 4500 ', 0, -4500, undefined])('passes %p through', (value) => {
    expect(blankToUndefined(value)).toBe(value);
  });
});

describe('NewMovementSchema', () => {
  it('accepts a valid movement', () => {
    expect(NewMovementSchema.parse(valid)).toEqual(valid);
  });

  it('parses dotted string amounts as thousands', () => {
    expect(NewMovementSchema.parse({ ...valid, amount: '1.000' }).amount).toBe(1000);
  });

  it('parses a negative dotted string amount', () => {
    expect(NewMovementSchema.parse({ ...valid, amount: '-4.500' }).amount).toBe(-4500);
  });

  // Unlike parseLooseAmount, the schema strips only dots, not '$' or spaces.
  it.each(['$4.500', '4 500', '4,500'])('rejects amount %p with a currency sign, spaces or a comma', (amount) => {
    expect(NewMovementSchema.safeParse({ ...valid, amount }).success).toBe(false);
  });

  it.each(['', '.', '  ', '\t', null])('rejects empty amount %p with the amount message', (amount) => {
    const result = NewMovementSchema.safeParse({ ...valid, amount });
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ['amount'], message: 'El monto debe ser un número válido' }),
    ]);
  });

  it('still accepts an amount of 0', () => {
    expect(NewMovementSchema.parse({ ...valid, amount: 0 }).amount).toBe(0);
    expect(NewMovementSchema.parse({ ...valid, amount: '0' }).amount).toBe(0);
  });

  it('accepts a text amount padded with spaces', () => {
    expect(NewMovementSchema.parse({ ...valid, amount: ' 4500 ' }).amount).toBe(4500);
  });

  it('keeps decimals of a numeric amount', () => {
    expect(NewMovementSchema.parse({ ...valid, amount: -4500.5 }).amount).toBe(-4500.5);
  });

  it.each([NaN, 'abc', undefined])('rejects non-numeric amount %p', (amount) => {
    expect(NewMovementSchema.safeParse({ ...valid, amount }).success).toBe(false);
  });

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

  it.each(['25-11-2026', '2026-13-01', 'ayer', ''])('rejects non-ISO date %p', (date) => {
    expect(NewMovementSchema.safeParse({ ...valid, date }).success).toBe(false);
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
