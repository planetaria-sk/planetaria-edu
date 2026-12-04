/**
 * Directions of the planets as seen from one another, from the heliocentric positions of one
 * instant: ecliptic longitude and latitude in the mean ecliptic and equinox of J2000.
 *
 * Light time and aberration are not applied: the direction is that of the straight line
 * between the two positions at the same instant. See docs/models/geocentric-directions.md.
 */

import { positionAt } from './planets.js';

const TURN = 2 * Math.PI;

/** @param {number} angle rad @returns {number} The same angle in [-pi, pi). */
export function wrapAngle(angle) {
  return angle - TURN * Math.floor((angle + Math.PI) / TURN);
}

/**
 * @param {number[]} d A direction [x, y, z] in ecliptic coordinates.
 * @returns {{ longitude: number, latitude: number, distance: number }} rad, rad, and the
 *   length of d; longitude in [0, 2 pi).
 */
function spherical([x, y, z]) {
  const longitude = Math.atan2(y, x);
  return {
    longitude: longitude < 0 ? longitude + TURN : longitude,
    latitude: Math.atan2(z, Math.hypot(x, y)),
    distance: Math.hypot(x, y, z),
  };
}

/**
 * @param {import('./planets.js').Planet} observer
 * @param {import('./planets.js').Planet} target
 * @param {number} time
 */
export function directionFrom(observer, target, time) {
  if (observer === target) throw new RangeError(`"${target}" cannot be seen from itself`);
  const from = positionAt(observer, time);
  return spherical(positionAt(target, time).map((x, i) => x - from[i]));
}

/**
 * Seen from the centre of the Earth, for which the Earth-Moon barycentre stands.
 * @param {import('./planets.js').Planet} planet
 * @param {number} time
 */
export function geocentricDirection(planet, time) {
  return directionFrom('earth', planet, time);
}

/** @param {number} time The direction of the Sun seen from the Earth. */
export function sunDirection(time) {
  return spherical(positionAt('earth', time).map((x) => -x));
}
