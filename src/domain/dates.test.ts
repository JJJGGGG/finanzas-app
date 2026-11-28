import { formatDate } from './dates';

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
