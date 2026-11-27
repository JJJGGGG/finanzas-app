export const fixedNow = (iso = '2026-01-15T12:00:00.000Z') => () => new Date(iso);

export const sequentialIds = (prefix = 'id') => {
  let n = 0;
  return () => `${prefix}-${++n}`;
};
