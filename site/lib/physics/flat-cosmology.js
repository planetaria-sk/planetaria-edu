/**
 * Distances in a flat universe of matter and a cosmological constant, for the lens presets whose
 * objects are far enough for the expansion to matter (SIM-008). D. W. Hogg, Distance measures in
 * cosmology, arXiv:astro-ph/9905116, eqs. 14, 15, 18 and 19. See docs/models/point-lens.md.
 */
import { SPEED_OF_LIGHT } from './constants.js';

/** Steps of Simpson's rule over the redshift. */
const STEPS = 512;

/**
 * @typedef {{ h0: number, omegaM: number }} Cosmology The Hubble constant, 1/s, and the density
 *   of matter in units of the critical density; the rest is the cosmological constant.
 */

/**
 * The comoving distance along the line of sight to redshift z, m.
 * @param {number} z
 * @param {Cosmology} cosmology
 */
export function comovingDistance(z, { h0, omegaM }) {
  if (!(z >= 0) || !Number.isFinite(z)) throw new RangeError(`redshift must be >= 0, got ${z}`);
  if (!(h0 > 0) || !(omegaM >= 0 && omegaM <= 1)) {
    throw new RangeError(`not a flat cosmology: h0 ${h0}, omegaM ${omegaM}`);
  }
  const inverse = (/** @type {number} */ at) => 1 / Math.sqrt(omegaM * (1 + at) ** 3 + 1 - omegaM);
  const h = z / STEPS;
  let sum = inverse(0) + inverse(z);
  for (let i = 1; i < STEPS; i++) sum += (i % 2 ? 4 : 2) * inverse(i * h);
  return (SPEED_OF_LIGHT / h0) * ((sum * h) / 3);
}

/**
 * The angular diameter distance of an object at redshift z seen from redshift `from`, m. The
 * distance between two objects is not the difference of their distances.
 * @param {number} z
 * @param {Cosmology} cosmology
 * @param {number} [from]
 */
export function angularDiameterDistance(z, cosmology, from = 0) {
  if (from > z) throw new RangeError(`the observer at ${from} must be in front of ${z}`);
  return (comovingDistance(z, cosmology) - comovingDistance(from, cosmology)) / (1 + z);
}
