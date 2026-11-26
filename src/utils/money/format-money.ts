import { Language } from '@/utils/settings/language-setting';

// Assumption: amounts are Chilean pesos with no decimals (schema parses "1.000" as 1000).
export const CURRENCY = 'CLP';

const LOCALES: Record<Language, string> = { es: 'es-CL', en: 'en-US' };

export type MoneyDirection = 'income' | 'expense' | 'neutral';

export function moneyDirection(amount: number): MoneyDirection {
  if (amount > 0) return 'income';
  if (amount < 0) return 'expense';
  return 'neutral';
}

/** Formats the absolute value; the sign is rendered separately so it never relies on color. */
export function formatMoney(amount: number, language: Language): string {
  return new Intl.NumberFormat(LOCALES[language], {
    style: 'currency',
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(Math.abs(amount));
}

/** Plain grouped number with no currency symbol (e.g. form previews): 4500 → "4.500" (es) / "4,500" (en). */
export function formatNumber(value: number, language: Language): string {
  return new Intl.NumberFormat(LOCALES[language], { maximumFractionDigits: 0 }).format(value);
}

/** Formats an ISO date (YYYY-MM-DD) for display without timezone shifts. */
export function formatDate(isoDate: string, language: Language, options?: Intl.DateTimeFormatOptions): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return new Intl.DateTimeFormat(LOCALES[language], options ?? { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(y, m - 1, d),
  );
}

/**
 * Parses an amount typed or spoken as text ("4.500", "$ 4.500", 4500) into a number.
 * Dots are thousands separators (CLP has no decimals). Returns NaN when it isn't a number.
 */
export function parseAmount(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return NaN;
  const normalized = value.replace(/[\s$.]/g, '');
  return normalized === '' ? NaN : Number(normalized);
}
