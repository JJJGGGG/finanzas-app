import { formatMoney, formatNumber, moneyDirection, parseAmount } from './money';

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

describe('formatNumber', () => {
  it('groups thousands for the language with no currency symbol', () => {
    expect(plain(formatNumber(4500, 'es'))).toBe('4.500');
    expect(plain(formatNumber(4500, 'en'))).toBe('4,500');
  });

  it('rounds away decimals', () => {
    expect(plain(formatNumber(1234.6, 'es'))).toBe('1.235');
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
