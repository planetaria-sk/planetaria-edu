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

/**
 * The angle at the observer between the directions to the Sun and to a target, in three
 * dimensions, rad. Accurate near 0 and near a half turn.
 * @param {number[]} observer Heliocentric position, m.
 * @param {number[]} target Heliocentric position, m.
 */
export function solarElongation(observer, target) {
  const toSun = observer.map((x) => -x);
  const toTarget = subtract(target, observer);
  const normal = [
    toSun[1] * toTarget[2] - toSun[2] * toTarget[1],
    toSun[2] * toTarget[0] - toSun[0] * toTarget[2],
    toSun[0] * toTarget[1] - toSun[1] * toTarget[0],
  ];
  return Math.atan2(Math.hypot(...normal), dot(toSun, toTarget));
}

/**
 * How far one body is ahead of another in heliocentric ecliptic longitude: the phase angle
 * measured at the Sun, rad, in (-pi, pi].
 * @param {number[]} reference Heliocentric position, m.
 * @param {number[]} other Heliocentric position, m.
 */
export function longitudeAhead(reference, other) {
  const angle = Math.atan2(
    reference[0] * other[1] - reference[1] * other[0],
    reference[0] * other[0] + reference[1] * other[1],
  );
  return angle <= -Math.PI ? Math.PI : angle;
}
