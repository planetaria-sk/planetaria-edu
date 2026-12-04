/**
 * Two idealised models of what is seen from the Earth: circular orbits in one plane, uniform
 * motion. One has the Sun in the middle, the other the Earth, with a circle carried on a circle.
 *
 * Positions are [x, y] in metres in the common plane, angles counterclockwise from the x axis,
 * time in seconds from an instant at which the planets are placed by their phases. See
 * docs/models/circular-models.md.
 */

import { MEAN_ORBIT_RADIUS, SIDEREAL_PERIOD, VENUS_MEAN_ORBIT_RADIUS } from './constants.js';

const TURN = 2 * Math.PI;

/** @typedef {{ radius: number, period: number }} Orbit */
/** @typedef {{ earth: Orbit, planet: Orbit }} Pair */

/** @type {Readonly<Orbit>} */
export const EARTH_ORBIT = Object.freeze({
  radius: MEAN_ORBIT_RADIUS.earth,
  period: SIDEREAL_PERIOD.earth,
});
/** @type {Readonly<Orbit>} */
export const MARS_ORBIT = Object.freeze({
  radius: MEAN_ORBIT_RADIUS.mars,
  period: SIDEREAL_PERIOD.mars,
});
/** @type {Readonly<Orbit>} */
export const VENUS_ORBIT = Object.freeze({
  radius: VENUS_MEAN_ORBIT_RADIUS,
  period: SIDEREAL_PERIOD.venus,
});
/** The Earth and Mars, both on the x axis at time 0: an opposition. */
export const MARS_PAIR = Object.freeze({ earth: EARTH_ORBIT, planet: MARS_ORBIT });

/**
 * @param {number} value
 * @param {string} name
 */
function assertPositive(value, name) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive finite number, got ${value}`);
  }
}

/**
 * Uniform motion on a circle about the origin.
 * @param {Orbit} orbit
 * @param {number} time s
 * @param {number} [phase] Angle at time 0, rad.
 * @returns {number[]}
 */
export function circularPosition({ radius, period }, time, phase = 0) {
  assertPositive(radius, 'radius');
  assertPositive(period, 'period');
  if (!Number.isFinite(time)) throw new RangeError(`time must be finite, got ${time}`);
  if (!Number.isFinite(phase)) throw new RangeError(`phase must be finite, got ${phase}`);
  const angle = (TURN * time) / period + phase;
  return [radius * Math.cos(angle), radius * Math.sin(angle)];
}

/**
 * The model with the Sun in the middle.
 * @param {Pair} pair
 * @param {number} time
 */
export function heliocentric(pair, time) {
  return {
    earth: circularPosition(pair.earth, time),
    planet: circularPosition(pair.planet, time),
  };
}

/**
 * The model with the Earth in the middle, for a planet outside the Earth's orbit. The centre of
 * the epicycle goes round the deferent with the period of the planet; the planet goes round the
 * epicycle with the period of the Earth, in step with the Sun. It is built from its own circles
 * and angles, not from the positions of the other model, so that the two can disagree.
 * @param {Pair} pair
 * @param {number} time
 */
export function geocentricOuter(pair, time) {
  // Seen from the Earth, the Sun stands opposite to where the Earth stands seen from the Sun.
  const sun = circularPosition(pair.earth, time, Math.PI);
  const centre = circularPosition(pair.planet, time);
  const spoke = circularPosition(pair.earth, time, Math.PI);
  return { sun, centre, planet: [centre[0] + spoke[0], centre[1] + spoke[1]] };
}

/**
 * @param {number[]} from
 * @param {number[]} to
 * @returns {number} Direction of `to` seen from `from`, rad in (-pi, pi].
 */
export function directionOf(from, to) {
  return Math.atan2(to[1] - from[1], to[0] - from[0]);
}

/**
 * @param {number[]} observer
 * @param {number[]} sun
 * @param {number[]} target
 * @returns {number} The angle between the Sun and the target seen by the observer, rad in [0, pi].
 */
export function separationAt(observer, sun, target) {
  const a = [sun[0] - observer[0], sun[1] - observer[1]];
  const b = [target[0] - observer[0], target[1] - observer[1]];
  return Math.atan2(Math.abs(a[0] * b[1] - a[1] * b[0]), a[0] * b[0] + a[1] * b[1]);
}
