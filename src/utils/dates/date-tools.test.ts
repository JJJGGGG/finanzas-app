import { getTodayDate, shiftDate } from './date-tools';

describe('getTodayDate', () => {
  afterEach(() => jest.useRealTimers());

  it('returns the local date as YYYY-MM-DD', () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 25, 12, 0, 0) });
    expect(getTodayDate()).toBe('2026-11-25');
  });

  it('uses the local day just before midnight', () => {
    jest.useFakeTimers({ now: new Date(2026, 0, 5, 23, 59, 59) });
    expect(getTodayDate()).toBe('2026-01-05');
  });

  it('pads month and day', () => {
    jest.useFakeTimers({ now: new Date(2026, 2, 7, 0, 0, 1) });
    expect(getTodayDate()).toMatch(/^2026-03-07$/);
  });
});

describe('shiftDate', () => {
  it.each([
    ['no deltas', '2026-11-25', {}, '2026-11-25'],
    ['negative days', '2026-11-25', { dayDelta: -1 }, '2026-11-24'],
    ['days across a month', '2026-11-03', { dayDelta: -5 }, '2026-10-29'],
    ['weeks', '2026-11-25', { weekDelta: -1 }, '2026-11-18'],
    ['months', '2026-11-25', { monthDelta: -1 }, '2026-10-25'],
    ['month-end clamp', '2026-01-31', { monthDelta: 1 }, '2026-02-28'],
    ['leap year clamp', '2028-03-31', { monthDelta: -1 }, '2028-02-29'],
    ['leap day', '2028-02-28', { dayDelta: 1 }, '2028-02-29'],
    ['year rollover back', '2026-01-02', { dayDelta: -3 }, '2025-12-30'],
    ['year rollover by months', '2026-01-15', { monthDelta: -2 }, '2025-11-15'],
    ['year rollover forward', '2026-12-31', { dayDelta: 1 }, '2027-01-01'],
    ['deltas add up, months first', '2026-03-31', { monthDelta: -1, weekDelta: -1, dayDelta: -1 }, '2026-02-20'],
  ])('%s', (_label, date, deltas, expected) => {
    expect(shiftDate(date, deltas)).toBe(expected);
  });

  it('rejects a date that is not YYYY-MM-DD', () => {
    expect(() => shiftDate('2026-11-3')).toThrow();
  });
});
