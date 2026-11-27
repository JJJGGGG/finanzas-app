import { ALLOWED_CATEGORIES, MovementInsertSchema } from './schema';

const valid = { name: 'Almuerzo', amount: -4500, category: 'Comida', date: '2026-11-25' };

describe('MovementInsertSchema', () => {
  it('accepts a valid movement', () => {
    expect(MovementInsertSchema.parse(valid)).toEqual(valid);
  });

  it('parses dotted string amounts as thousands', () => {
    expect(MovementInsertSchema.parse({ ...valid, amount: '1.000' }).amount).toBe(1000);
  });

  it('rejects names shorter than 2 characters', () => {
    expect(MovementInsertSchema.safeParse({ ...valid, name: 'P' }).success).toBe(false);
  });

  it('accepts a 2-character name', () => {
    expect(MovementInsertSchema.safeParse({ ...valid, name: 'Té' }).success).toBe(true);
  });

  it.each(ALLOWED_CATEGORIES)('accepts category %s', (category) => {
    expect(MovementInsertSchema.safeParse({ ...valid, category }).success).toBe(true);
  });

  it('rejects unknown categories', () => {
    expect(MovementInsertSchema.safeParse({ ...valid, category: 'Transporte' }).success).toBe(false);
  });

  it.each([NaN, 'abc', undefined])('rejects non-numeric amount %p', (amount) => {
    expect(MovementInsertSchema.safeParse({ ...valid, amount }).success).toBe(false);
  });

  it.each(['25-11-2026', '2026-13-01', 'ayer', ''])('rejects non-ISO date %p', (date) => {
    expect(MovementInsertSchema.safeParse({ ...valid, date }).success).toBe(false);
  });
});
