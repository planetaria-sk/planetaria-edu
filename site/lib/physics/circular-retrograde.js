/**
 * Standstills and backward motion of an outer planet in the idealised model of circular orbits
 * in one plane, analytically. Time in seconds from the opposition. See
 * docs/models/circular-models.md.
 */

import { directionOf, heliocentric } from './circular-models.js';
import { wrapAngle } from './geocentric.js';

const TURN = 2 * Math.PI;

/** @typedef {import('./circular-models.js').Orbit} Orbit */
/** @typedef {import('./circular-models.js').Pair} Pair */

/**
 * The time after which two planets stand in the same places relative to one another.
 * @param {Orbit} a
 * @param {Orbit} b
 * @returns {number} s
 */
export function synodicPeriod(a, b) {
  const difference = Math.abs(1 / a.period - 1 / b.period);
  if (!(difference > 0))
    throw new RangeError('planets of equal periods never overtake one another');
  return 1 / difference;
}

/**
 * The time from an opposition to either stationary point. The direction from the Earth to the
 * planet stops changing where the cosine of the angle between the two planets, seen from the
 * Sun, is (a^2 n + A^2 N) / (a A (n + N)), with a and n the radius and angular rate of the
 * planet, A and N those of the Earth.
 * @param {Pair} pair
 * @returns {number} s
 */
export function stationOffset({ earth, planet }) {
  if (!(planet.radius > earth.radius)) {
    throw new RangeError('the planet must be outside the orbit of the Earth');
  }
  const synodic = synodicPeriod(earth, planet);
  const N = TURN / earth.period;
  const n = TURN / planet.period;
  const A = earth.radius;
  const a = planet.radius;
  const cosine = (a * a * n + A * A * N) / (a * A * (n + N));
  if (!(Math.abs(cosine) <= 1)) throw new RangeError('these orbits have no stationary point');
  return (Math.acos(cosine) / TURN) * synodic;
}

/**
 * The backward motion around the opposition at time 0.
 * @param {Pair} pair
 * @returns {{ first: number, second: number, duration: number, arc: number }} The two
 *   stationary points and the length between them, s; the arc between their directions, rad.
 */
export function backwardMotion(pair) {
  const offset = stationOffset(pair);
  const seen = (/** @type {number} */ time) => {
    const { earth, planet } = heliocentric(pair, time);
    return directionOf(earth, planet);
  };
  return {
    first: -offset,
    second: offset,
    duration: 2 * offset,
    arc: wrapAngle(seen(-offset) - seen(offset)),
  };
}
