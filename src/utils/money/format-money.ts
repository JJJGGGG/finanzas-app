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

/** Formats an ISO date (YYYY-MM-DD) for display without timezone shifts. */
export function formatDate(isoDate: string, language: Language, options?: Intl.DateTimeFormatOptions): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return new Intl.DateTimeFormat(LOCALES[language], options ?? { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(y, m - 1, d),
  );
}
