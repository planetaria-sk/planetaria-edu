/**
 * Motion around the Sun alone from a position and velocity: Kepler's equation through the
 * difference of eccentric anomalies, and the f and g functions. Elliptic orbits only.
 * See docs/models/lambert-transfer.md.
 */

import { SUN_GM } from './constants.js';
import { solveKepler } from './kepler.js';

/** @typedef {{ position: number[], velocity: number[] }} StateVector m and m/s. */

/**
 * @param {StateVector} state
 * @param {number} mu
 */
function orbitOf({ position, velocity }, mu) {
  const r = Math.hypot(...position);
  const speed = Math.hypot(...velocity);
  if (!(Number.isFinite(r) && r > 0 && Number.isFinite(speed))) {
    throw new RangeError('the state must be a finite position away from the Sun and a velocity');
  }
  if (!(Number.isFinite(mu) && mu > 0)) {
    throw new RangeError(`gravitational parameter must be positive, got ${mu}`);
  }
  const a = 1 / (2 / r - (speed * speed) / mu);
  if (!(a > 0 && Number.isFinite(a))) throw new RangeError('unbound orbit: only ellipses');
  const radial = position[0] * velocity[0] + position[1] * velocity[1] + position[2] * velocity[2];
  return { r, a, eCos: 1 - r / a, eSin: radial / Math.sqrt(mu * a) };
}

/**
 * The state a time after (or, negative, before) a given one.
 * @param {StateVector} state
 * @param {number} dt s.
 * @param {number} [mu] m^3/s^2.
 * @returns {StateVector}
 */
export function propagate(state, dt, mu = SUN_GM) {
  if (!Number.isFinite(dt)) throw new RangeError(`time step must be finite, got ${dt}`);
  const { r, a, eCos, eSin } = orbitOf(state, mu);
  const eccentricity = Math.hypot(eCos, eSin);
  const start = Math.atan2(eSin, eCos);
  const motion = Math.sqrt(mu / a ** 3);
  const end = solveKepler(start - eSin + motion * dt, eccentricity);
  const turned = end - start;
  const versine = 1 - Math.cos(turned);
  const f = 1 - (a / r) * versine;
  const g = dt + (Math.sin(turned) - turned) / motion;
  const position = state.position.map((x, i) => f * x + g * state.velocity[i]);
  const distance = Math.hypot(...position);
  const fDot = (-Math.sqrt(mu * a) / (distance * r)) * Math.sin(turned);
  const gDot = 1 - (a / distance) * versine;
  return { position, velocity: state.position.map((x, i) => fDot * x + gDot * state.velocity[i]) };
}

/**
 * Points along the whole ellipse of a state, equally spaced in time, from that state.
 * @param {StateVector} state
 * @param {number} segments
 * @param {number} [mu]
 * @returns {number[][]} segments + 1 positions; the last closes the ellipse.
 */
export function orbitEllipse(state, segments, mu = SUN_GM) {
  const { a } = orbitOf(state, mu);
  const period = 2 * Math.PI * Math.sqrt(a ** 3 / mu);
  return Array.from(
    { length: segments + 1 },
    (_, i) => propagate(state, (period * i) / segments, mu).position,
  );
}
