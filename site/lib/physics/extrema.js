/**
 * Smallest and largest values over a span of time: a coarse scan, then golden-section
 * refinement around the best sample.
 */

import { SECONDS_PER_DAY } from './constants.js';
import { distanceAt } from './geometry.js';
import { lightTime } from './light-time.js';

const GOLDEN = (Math.sqrt(5) - 1) / 2;
const REFINEMENTS = 60;

/**
 * @param {(time: number) => number} f
 * @param {number} start
 * @param {number} end
 * @param {number} step Short enough that each extremum is bracketed by neighbouring samples.
 * @param {1 | -1} sign 1 for the maximum, -1 for the minimum.
 */
function best(f, start, end, step, sign) {
  let time = start;
  let value = f(start);
  const consider = (/** @type {number} */ t) => {
    const v = f(t);
    if (sign * v > sign * value) {
      time = t;
      value = v;
    }
  };
  for (let i = 1; start + i * step < end; i++) consider(start + i * step);
  consider(end);
  let low = Math.max(start, time - step);
  let high = Math.min(end, time + step);
  for (let i = 0; i < REFINEMENTS; i++) {
    const a = high - GOLDEN * (high - low);
    const b = low + GOLDEN * (high - low);
    if (sign * f(a) > sign * f(b)) high = b;
    else low = a;
  }
  consider((low + high) / 2);
  return { time, value };
}

/**
 * @param {(time: number) => number} f
 * @param {number} start
 * @param {number} end
 * @param {number} step
 */
export function findExtrema(f, start, end, step) {
  return { min: best(f, start, end, step, -1), max: best(f, start, end, step, 1) };
}

/**
 * Nearest and farthest instants of Earth and Mars between two times.
 * @param {number} start
 * @param {number} end
 */
export function distanceExtrema(start, end) {
  const { min, max } = findExtrema(distanceAt, start, end, SECONDS_PER_DAY);
  return { nearest: min, farthest: max };
}

/**
 * The longest one-way light time of a signal sent from Earth between two times.
 * @param {number} start
 * @param {number} end
 */
export function longestLightTime(start, end) {
  const duration = (/** @type {number} */ departure) =>
    lightTime({ from: 'earth', to: 'mars', departure }).duration;
  return best(duration, start, end, SECONDS_PER_DAY, 1);
}
