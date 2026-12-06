// The independent brute-force scan of the launch windows, cut into parts. Each date is checked
// against a plain scan of whole-day flight times; the parts together are the whole sweep.
import { expect } from 'vitest';
import { windowAt } from '../../../site/lib/physics/launch-windows.js';
import { MODEL_END_TIME, START_TIME, END_TIME } from './launch-dates.js';
import { DAY } from './orbit.js';
import { bruteBestCost } from './transfer.js';

/** For tests that run long by design: the whole sweep is far longer than the usual limit. */
export const LONG = { timeout: 240000 };

/** Whole-day flight times only, so a date within 5 m/s of the limit may fall either way. */
export function check(d) {
  const cost = bruteBestCost(d, MODEL_END_TIME - DAY);
  if (Math.abs(cost - 7700) < 5) return;
  expect(windowAt(d) !== null, `date ${d}: brute cost ${cost}`).toBe(cost <= 7700);
}

/** Every tenth day from 2000 to 2050. */
export const TENTH_DAYS = (() => {
  const days = [];
  for (let d = START_TIME; d < END_TIME; d += 10 * DAY) days.push(d);
  return days;
})();

/** @template T @param {T[]} list @param {number} parts @returns {T[][]} Consecutive pieces. */
export function cut(list, parts) {
  const size = Math.ceil(list.length / parts);
  return Array.from({ length: parts }, (_, k) => list.slice(k * size, (k + 1) * size));
}
