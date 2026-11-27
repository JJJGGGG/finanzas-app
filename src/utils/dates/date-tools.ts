export function getTodayDate() {
  const options = { year: 'numeric', month: '2-digit', day: '2-digit' } as const;
  const formatter = new Intl.DateTimeFormat('fr-CA', options);

  const localDate = formatter.format(new Date());

  return localDate;
}

export type DateShift = { dayDelta?: number; weekDelta?: number; monthDelta?: number };

// Shifts a YYYY-MM-DD date in calendar terms, in UTC so there's no timezone drift.
// Months go first, clamped to the month's last day (01-31 + 1 month = 02-28), then weeks and days.
export function shiftDate(date: string, { dayDelta = 0, weekDelta = 0, monthDelta = 0 }: DateShift = {}): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new Error(`Expected a YYYY-MM-DD date, got "${date}"`);
  const [year, month, day] = match.slice(1).map(Number);

  const totalMonths = year * 12 + (month - 1) + monthDelta;
  const newYear = Math.floor(totalMonths / 12);
  const newMonth = totalMonths - newYear * 12;
  const lastDay = new Date(Date.UTC(newYear, newMonth + 1, 0)).getUTCDate();

  const shifted = new Date(Date.UTC(newYear, newMonth, Math.min(day, lastDay) + weekDelta * 7 + dayDelta));
  return shifted.toISOString().slice(0, 10);
}
