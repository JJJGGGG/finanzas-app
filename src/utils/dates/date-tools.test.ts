import { getTodayDate } from './date-tools';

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
