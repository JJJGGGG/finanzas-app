export function getTodayDate() {
  const options = { year: 'numeric', month: '2-digit', day: '2-digit' } as const;
  const formatter = new Intl.DateTimeFormat('fr-CA', options);

  const localDate = formatter.format(new Date());

  return localDate;
}