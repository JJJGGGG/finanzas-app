const ISO_DATE = new Intl.DateTimeFormat('fr-CA', { year: 'numeric', month: '2-digit', day: '2-digit' });

// A local date as YYYY-MM-DD (the format stored in the DB).
export function toIsoDate(date: Date): string {
  return ISO_DATE.format(date);
}

// A YYYY-MM-DD string as a local Date (midnight), for date pickers.
export function fromIsoDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function getTodayDate() {
  return toIsoDate(new Date());
}
