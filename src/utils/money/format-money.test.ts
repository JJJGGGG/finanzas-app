import { formatDate, formatMoney, moneyDirection, parseAmount } from './format-money';

// Intl inserts non-breaking spaces in some locales; normalize for comparisons.
const plain = (s: string) => s.replace(/\s/g, ' ');

describe('moneyDirection', () => {
  it.each([
    [4500, 'income'],
    [-4500, 'expense'],
    [0, 'neutral'],
  ] as const)('%p -> %s', (amount, expected) => {
    expect(moneyDirection(amount)).toBe(expected);
  });
});

describe('formatMoney', () => {
  it('formats CLP in Spanish with thousands dots and no decimals', () => {
    expect(plain(formatMoney(4500, 'es'))).toBe('$4.500');
  });

  it('formats the absolute value so the sign is rendered separately', () => {
    expect(formatMoney(-4500, 'es')).toBe(formatMoney(4500, 'es'));
  });

  it('rounds away decimals', () => {
    expect(plain(formatMoney(1234.6, 'es'))).toBe('$1.235');
  });

  it('uses the English locale for en', () => {
    expect(plain(formatMoney(4500, 'en'))).toMatch(/4,500/);
  });
});

describe('formatDate', () => {
  it('keeps the calendar day (no UTC shift)', () => {
    // new Date('2026-01-01') would be UTC midnight, i.e. Dec 31 in Chile.
    expect(formatDate('2026-01-01', 'es', { day: 'numeric' })).toBe('1');
    expect(formatDate('2026-12-31', 'es', { year: 'numeric' })).toBe('2026');
  });

  it('returns invalid input unchanged', () => {
    expect(formatDate('ayer', 'es')).toBe('ayer');
    expect(formatDate('', 'es')).toBe('');
  });
});

describe('parseAmount', () => {
  it.each([
    ['4.500', 4500],
    ['$ 4.500', 4500],
    ['$4.500.000', 4500000],
    [' 4500 ', 4500],
    [4500, 4500],
    [-4500, -4500],
  ])('%p -> %p', (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it.each([[''], ['abc'], [undefined], [null], [{}], ['  ']])('%p -> NaN', (input) => {
    expect(parseAmount(input)).toBeNaN();
  });
});
