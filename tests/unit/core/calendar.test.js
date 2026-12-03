import { describe, it, expect } from 'vitest';
import { dateOfTime, timeOfDate } from '../../../site/lib/core/calendar.js';

// Simulation time: seconds from J2000.0 (2000-01-01 12:00), on the ephemeris time scale (TDB).
// All cases are counted by hand.
const DAY = 86400;
const start = -43200; // 2000-01-01 00:00

describe('calendar: simulation time to calendar date', () => {
  const cases = [
    [0, 2000, 1, 1, 'J2000.0 is noon on 2000-01-01'],
    [start, 2000, 1, 1, 'window start'],
    [start - 1, 1999, 12, 31, 'one second before the window'],
    [start + 59 * DAY, 2000, 2, 29, 'leap day of a year divisible by 400'],
    [start + 60 * DAY, 2000, 3, 1, 'the day after it'],
    [start + 366 * DAY, 2001, 1, 1, '2000 has 366 days'],
    [start + 18263 * DAY - 1, 2049, 12, 31, 'last second of the window'],
    [start + 18263 * DAY, 2050, 1, 1, 'window end: 50 x 365 + 13 leap days'],
  ];
  for (const [t, year, month, day, why] of cases) {
    it(`${year}-${month}-${day}: ${why}`, () => {
      expect(dateOfTime(t)).toEqual({ year, month, day });
    });
  }

  it('knows that 2100 is not a leap year', () => {
    const t = timeOfDate(2100, 2, 28) + DAY;
    expect(dateOfTime(t)).toEqual({ year: 2100, month: 3, day: 1 });
  });

  it('rejects non-finite time', () => {
    for (const t of [NaN, Infinity]) expect(() => dateOfTime(t)).toThrow(RangeError);
  });
});

describe('calendar: calendar date to simulation time (00:00)', () => {
  it('matches the hand-counted cases', () => {
    expect(timeOfDate(2000, 1, 1)).toBe(start);
    expect(timeOfDate(2050, 1, 1)).toBe(start + 18263 * DAY);
    // 2000 (366) + 23 years to 2023 inclusive, with leap days 2004 ... 2020 (5)
    expect(timeOfDate(2024, 2, 29)).toBe(start + (24 * 365 + 6 + 59) * DAY);
  });

  it('round-trips every day of the window', () => {
    for (let k = 0; k <= 18263; k++) {
      const t = start + k * DAY;
      const { year, month, day } = dateOfTime(t);
      expect(timeOfDate(year, month, day)).toBe(t);
    }
  });
});
