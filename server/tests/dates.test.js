const {
  isValidDate,
  isFutureDate,
  getDailyRange,
  getMonthToDateRange,
  getPreviousMonthRange,
} = require('../src/utils/dates');

describe('report date ranges', () => {
  test('daily is just the selected date', () => {
    expect(getDailyRange('2026-10-15')).toEqual({ from: '2026-10-15', to: '2026-10-15' });
  });

  test('month-to-date starts on the 1st', () => {
    expect(getMonthToDateRange('2026-10-15')).toEqual({ from: '2026-10-01', to: '2026-10-15' });
  });

  test('monthly is the whole previous month', () => {
    expect(getPreviousMonthRange('2026-10-15')).toEqual({ from: '2026-09-01', to: '2026-09-30' });
  });

  test('monthly in January gives December of last year', () => {
    expect(getPreviousMonthRange('2026-01-10')).toEqual({ from: '2025-12-01', to: '2025-12-31' });
  });

  test('monthly handles February in a leap year', () => {
    expect(getPreviousMonthRange('2028-03-05')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
  });
});

describe('date checks', () => {
  test('isValidDate rejects wrong dates', () => {
    expect(isValidDate('2026-10-15')).toBe(true);
    expect(isValidDate('2026-02-30')).toBe(false);
    expect(isValidDate('15-10-2026')).toBe(false);
    expect(isValidDate('')).toBe(false);
  });

  test('isFutureDate compares with today', () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 9, 15, 10, 0, 0)); // 15 Oct 2026
    expect(isFutureDate('2026-10-15')).toBe(false);
    expect(isFutureDate('2026-10-16')).toBe(true);
    expect(isFutureDate('2026-10-14')).toBe(false);
    jest.useRealTimers();
  });
});
