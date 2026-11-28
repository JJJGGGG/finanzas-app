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

  it('parses a negative dotted string amount', () => {
    expect(MovementInsertSchema.parse({ ...valid, amount: '-4.500' }).amount).toBe(-4500);
  });

  // Unlike parseAmount, the schema strips only dots, not '$' or spaces.
  it.each(['$4.500', '4 500', '4,500'])('rejects amount %p with a currency sign, spaces or a comma', (amount) => {
    expect(MovementInsertSchema.safeParse({ ...valid, amount }).success).toBe(false);
  });

  // z.coerce.number turns these into 0 instead of rejecting them.
  it.each(['', '.', '  ', null])('coerces amount %p to 0', (amount) => {
    expect(MovementInsertSchema.parse({ ...valid, amount }).amount).toBe(0);
  });

  it('keeps decimals of a numeric amount', () => {
    expect(MovementInsertSchema.parse({ ...valid, amount: -4500.5 }).amount).toBe(-4500.5);
  });

  it.each([NaN, 'abc', undefined])('rejects non-numeric amount %p', (amount) => {
    expect(MovementInsertSchema.safeParse({ ...valid, amount }).success).toBe(false);
  });

  it.each(['25-11-2026', '2026-13-01', 'ayer', ''])('rejects non-ISO date %p', (date) => {
    expect(MovementInsertSchema.safeParse({ ...valid, date }).success).toBe(false);
  });
});
