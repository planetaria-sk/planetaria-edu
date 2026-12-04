/**
 * Oppositions of Mars, its stationary points in ecliptic longitude and the backward motion
 * between them. All are computed from the planetary model. Time in seconds from J2000.0 (TDB).
 * See docs/models/geocentric-directions.md.
 */

import { SECONDS_PER_DAY } from './constants.js';
import { findExtrema } from './extrema.js';
import { geocentricDirection, sunDirection, wrapAngle } from './geocentric.js';

/** How far either side of an opposition the stationary points are looked for, s. */
export const APPARITION_REACH = 100 * SECONDS_PER_DAY;
/** Step of the search for oppositions, s. Oppositions are more than 700 days apart. */
const SEARCH_STEP = 10 * SECONDS_PER_DAY;
/** Width of the bracket at which the bisection for an opposition stops, s. */
const TOLERANCE = 1;

/** Zero when Mars and the Sun are half a turn apart in longitude. @param {number} time */
const fromOpposite = (time) =>
  wrapAngle(geocentricDirection('mars', time).longitude - sunDirection(time).longitude - Math.PI);

/**
 * @param {number} low
 * @param {number} high A bracket in which the function changes sign once.
 */
function bisect(low, high) {
  const sign = Math.sign(fromOpposite(low));
  while (high - low > TOLERANCE) {
    const middle = (low + high) / 2;
    if (Math.sign(fromOpposite(middle)) === sign) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/**
 * The oppositions of Mars between two times, in order.
 * @param {number} from
 * @param {number} to
 * @returns {number[]}
 */
export function oppositionsBetween(from, to) {
  /** @type {number[]} */
  const found = [];
  let time = from;
  let value = fromOpposite(time);
  while (time < to) {
    const next = Math.min(time + SEARCH_STEP, to);
    const nextValue = fromOpposite(next);
    // A sign change near zero is an opposition; one near a half turn is the wrap of the angle.
    if (value * nextValue < 0 && Math.abs(value) < Math.PI / 2) found.push(bisect(time, next));
    time = next;
    value = nextValue;
  }
  return found;
}

/**
 * The longitude of Mars carried continuously past 0, near a reference longitude.
 * @param {number} time
 * @param {number} reference rad
 */
export function unwrappedLongitude(time, reference) {
  return reference + wrapAngle(geocentricDirection('mars', time).longitude - reference);
}

/**
 * The backward motion around an opposition. The longitude is largest at the first stationary
 * point and smallest at the second. Each is found by a one-day scan and golden-section
 * refinement, to better than a minute.
 * @param {number} opposition Time of the opposition.
 */
export function apparition(opposition) {
  const { longitude } = geocentricDirection('mars', opposition);
  const offset = (/** @type {number} */ time) => unwrappedLongitude(time, longitude) - longitude;
  const before = findExtrema(
    offset,
    opposition - APPARITION_REACH,
    opposition,
    SECONDS_PER_DAY,
  ).max;
  const after = findExtrema(offset, opposition, opposition + APPARITION_REACH, SECONDS_PER_DAY).min;
  return {
    opposition,
    longitude,
    firstStation: before.time,
    secondStation: after.time,
    duration: after.time - before.time,
    arc: before.value - after.value,
  };
}
