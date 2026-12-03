/**
 * Lambert's problem: the two-body orbit around the Sun that joins two positions in a given time.
 *
 * Universal-variable formulation after Bate, Mueller and White, solved by bisection, for prograde
 * transfers of less than one revolution. See docs/models/lambert-transfer.md.
 *
 * SI units; heliocentric ecliptic coordinates.
 */

import { SUN_GM } from './constants.js';

/** Below this the plane of the transfer is not defined by the two positions. */
const SINGULAR_SINE = 1e-8;
/** The universal variable stays below one revolution. */
const Z_MAX = 4 * Math.PI * Math.PI - 1e-9;
const Z_FIRST_LOW = -40;
/** Largest accepted error of the flight time of the answer, relative. */
const TIME_TOLERANCE = 1e-8;

/** @param {number} z Stumpff's C(z). */
function stumpffC(z) {
  if (Math.abs(z) < 1e-6) return 0.5 - z / 24 + (z * z) / 720;
  return z > 0 ? (1 - Math.cos(Math.sqrt(z))) / z : (Math.cosh(Math.sqrt(-z)) - 1) / -z;
}

/** @param {number} z Stumpff's S(z). */
function stumpffS(z) {
  if (Math.abs(z) < 1e-6) return 1 / 6 - z / 120 + (z * z) / 5040;
  const root = Math.sqrt(Math.abs(z));
  return z > 0 ? (root - Math.sin(root)) / root ** 3 : (Math.sinh(root) - root) / root ** 3;
}

/**
 * @param {number[]} p
 * @param {string} name
 */
function radiusOf(p, name) {
  const r = Math.hypot(...p);
  if (!(Number.isFinite(r) && r > 0)) {
    throw new RangeError(`${name} must be a finite position away from the Sun, got ${p}`);
  }
  return r;
}

/**
 * @param {{ from: number[], to: number[], duration: number, mu?: number }} problem Positions in
 *   metres, flight time in seconds, gravitational parameter in m^3/s^2.
 * @returns {{ departureVelocity: number[], arrivalVelocity: number[], transferAngle: number }}
 *   Velocities in m/s, angle in rad within (0, 2 pi).
 */
export function lambert({ from, to, duration, mu = SUN_GM }) {
  const r1 = radiusOf(from, 'departure position');
  const r2 = radiusOf(to, 'arrival position');
  if (!(Number.isFinite(duration) && duration > 0)) {
    throw new RangeError(`flight time must be positive and finite, got ${duration}`);
  }
  if (!(Number.isFinite(mu) && mu > 0)) {
    throw new RangeError(`gravitational parameter must be positive, got ${mu}`);
  }

  const normal = [
    from[1] * to[2] - from[2] * to[1],
    from[2] * to[0] - from[0] * to[2],
    from[0] * to[1] - from[1] * to[0],
  ];
  const cross = Math.hypot(...normal);
  if (cross / (r1 * r2) < SINGULAR_SINE) {
    throw new RangeError('singular geometry: the transfer angle is 0 or 180 degrees');
  }
  const short = Math.atan2(cross, from[0] * to[0] + from[1] * to[1] + from[2] * to[2]);
  // Prograde: the angle is measured counterclockwise seen from the north ecliptic pole.
  const transferAngle = normal[2] < 0 ? 2 * Math.PI - short : short;
  // The half-angle form stays accurate next to a half turn.
  const A = Math.sqrt(2 * r1 * r2) * Math.cos(transferAngle / 2);

  /** @param {number} z */
  const yOf = (z) => r1 + r2 + (A * (z * stumpffS(z) - 1)) / Math.sqrt(stumpffC(z));
  /** Flight time of the orbit with universal variable z; -Infinity where there is none. */
  const timeOf = (/** @type {number} */ z) => {
    const y = yOf(z);
    if (!(y >= 0)) return -Infinity;
    return ((y / stumpffC(z)) ** 1.5 * stumpffS(z) + A * Math.sqrt(y)) / Math.sqrt(mu);
  };

  let low = Z_FIRST_LOW;
  while (timeOf(low) > duration) low *= 2;
  let high = Z_MAX;
  let z = (low + high) / 2;
  while (z > low && z < high) {
    if (timeOf(z) < duration) low = z;
    else high = z;
    z = (low + high) / 2;
  }
  if (!(Math.abs(timeOf(z) - duration) <= TIME_TOLERANCE * duration)) {
    throw new RangeError(`no transfer can be computed for a flight time of ${duration} s`);
  }

  const y = yOf(z);
  const f = 1 - y / r1;
  const g = A * Math.sqrt(y / mu);
  const gDot = 1 - y / r2;
  return {
    departureVelocity: to.map((x, i) => (x - f * from[i]) / g),
    arrivalVelocity: to.map((x, i) => (gDot * x - from[i]) / g),
    transferAngle,
  };
}
