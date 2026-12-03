/**
 * Earth, Mars and Sun geometry. The Sun is at the origin. See docs/models/light-time.md.
 */

import { DISRUPTION_ANGLE, SOLAR_RADIUS } from './constants.js';
import { positionAt } from './planets.js';

/**
 * @param {number[]} a
 * @param {number[]} b
 */
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * @param {number[]} a
 * @param {number[]} b
 */
const subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** @param {number} time @returns {number} Earth-Mars distance at one instant, m. */
export function distanceAt(time) {
  return Math.hypot(...subtract(positionAt('mars', time), positionAt('earth', time)));
}

/** @param {number} time @returns {number} Sun-Earth-Mars angle (vertex at Earth), rad. */
export function elongationAt(time) {
  const earth = positionAt('earth', time);
  const toSun = earth.map((x) => -x);
  const toMars = subtract(positionAt('mars', time), earth);
  const cosine = dot(toSun, toMars) / (Math.hypot(...toSun) * Math.hypot(...toMars));
  return Math.acos(Math.min(1, Math.max(-1, cosine)));
}

/**
 * True when the straight segment from one point to another passes within one solar radius of
 * the Sun's centre, in three dimensions.
 * @param {number[]} from
 * @param {number[]} to
 */
export function isPathBlocked(from, to) {
  const direction = subtract(to, from);
  const along = Math.min(1, Math.max(0, -dot(from, direction) / dot(direction, direction)));
  return Math.hypot(...from.map((x, i) => x + along * direction[i])) < SOLAR_RADIUS;
}

/** @param {number} elongation Sun-Earth-Mars angle, rad. */
export function isDisrupted(elongation) {
  return elongation < DISRUPTION_ANGLE;
}
