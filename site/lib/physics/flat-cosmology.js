/**
 * Distances in a flat universe of matter and a cosmological constant, for the lens presets whose
 * objects are far enough for the expansion to matter (SIM-008). D. W. Hogg, Distance measures in
 * cosmology, arXiv:astro-ph/9905116, eqs. 14, 15, 18 and 19. See docs/models/point-lens.md.
 */
import { NEWTON_G, SPEED_OF_LIGHT, STEFAN_BOLTZMANN } from './constants.js';

/** Steps of Simpson's rule over the redshift. */
const STEPS = 512;

/**
 * @typedef {{ h0: number, omegaM: number, omegaR?: number }} Cosmology The Hubble constant, 1/s,
 *   the density of matter and the density of radiation (none if omitted) in units of the critical
 *   density; the rest is the cosmological constant.
 */

/** @param {Cosmology} cosmology @returns {number} The cosmological constant's share. */
function checked({ h0, omegaM, omegaR = 0 }) {
  if (!(h0 > 0) || !(omegaM >= 0 && omegaM <= 1) || !(omegaR >= 0 && omegaM + omegaR <= 1)) {
    throw new RangeError(`not a flat cosmology: h0 ${h0}, omegaM ${omegaM}, omegaR ${omegaR}`);
  }
  return 1 - omegaM - omegaR;
}

/**
 * The comoving distance along the line of sight to redshift z, m.
 * @param {number} z
 * @param {Cosmology} cosmology
 */
export function comovingDistance(z, cosmology) {
  if (!(z >= 0) || !Number.isFinite(z)) throw new RangeError(`redshift must be >= 0, got ${z}`);
  const { h0, omegaM, omegaR = 0 } = cosmology;
  const lambda = checked(cosmology);
  const inverse = (/** @type {number} */ at) =>
    1 / Math.sqrt(omegaM * (1 + at) ** 3 + omegaR * (1 + at) ** 4 + lambda);
  // Simpson's rule in ln(1 + z), where the integrand varies slowly even at a redshift of a thousand.
  const top = Math.log1p(z);
  const h = top / STEPS;
  const along = (/** @type {number} */ x) => Math.exp(x) * inverse(Math.expm1(x));
  let sum = along(0) + along(top);
  for (let i = 1; i < STEPS; i++) sum += (i % 2 ? 4 : 2) * along(i * h);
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

/**
 * The comoving distance to the particle horizon, the edge of the observable universe, m: Davis and
 * Lineweaver 2004, astro-ph/0310808. In the scale factor a = 1 / (1 + z) the integral is
 * `c / H0 * integral from 0 to 1 of da / sqrt(omegaM a + omegaR + omegaLambda a^4)`, which is
 * finite only with radiation, so a positive `omegaR` is needed.
 * @param {Cosmology} cosmology
 */
export function particleHorizon(cosmology) {
  const { h0, omegaM, omegaR = 0 } = cosmology;
  const lambda = checked(cosmology);
  if (!(omegaR > 0)) throw new RangeError('the horizon needs radiation: omegaR must be positive');
  // The substitution a = u^4 takes the steep start near a = 0 out of the integrand.
  const f = (/** @type {number} */ u) => {
    const a = u ** 4;
    return (4 * u ** 3) / Math.sqrt(omegaM * a + omegaR + lambda * a ** 4);
  };
  const h = 1 / STEPS;
  let sum = f(0) + f(1);
  for (let i = 1; i < STEPS; i++) sum += (i % 2 ? 4 : 2) * f(i * h);
  return (SPEED_OF_LIGHT / h0) * ((sum * h) / 3);
}

/**
 * The age of the universe at redshift z, s: the time since the beginning, for a flat universe of
 * matter, radiation and a cosmological constant. In the scale factor a = 1 / (1 + z) it is
 * `1 / H0 * integral from 0 to a of a' da' / sqrt(omegaM a' + omegaR + omegaLambda a'^4)`. The
 * radiation is needed for the integral to start at the beginning.
 * @param {number} z
 * @param {Cosmology} cosmology
 */
export function cosmicAge(z, cosmology) {
  if (!(z >= 0) || !Number.isFinite(z)) throw new RangeError(`redshift must be >= 0, got ${z}`);
  const { h0, omegaM, omegaR = 0 } = cosmology;
  const lambda = checked(cosmology);
  if (!(omegaR > 0)) throw new RangeError('the age needs radiation: omegaR must be positive');
  const top = 1 / (1 + z);
  // The substitution a = top * u^2 takes the steep start near a = 0 out of the integrand.
  const f = (/** @type {number} */ u) => {
    const a = top * u * u;
    return (a * 2 * top * u) / Math.sqrt(omegaM * a + omegaR + lambda * a ** 4);
  };
  const h = 1 / STEPS;
  let sum = f(0) + f(1);
  for (let i = 1; i < STEPS; i++) sum += (i % 2 ? 4 : 2) * f(i * h);
  return (1 / h0) * ((sum * h) / 3);
}

/**
 * The time light has travelled from redshift z to us, s.
 * @param {number} z
 * @param {Cosmology} cosmology
 */
export const lookbackTime = (z, cosmology) => cosmicAge(0, cosmology) - cosmicAge(z, cosmology);

/**
 * The density of radiation today, in units of the critical density, from the temperature of the
 * microwave background and the number of neutrino species. The photons have the energy density
 * `4 sigma T^4 / c`, so `Omega_gamma = 8 pi G / (3 H0^2) * 4 sigma T^4 / c^3`; each effective
 * neutrino species adds `7/8 (4/11)^(4/3)` of that (the standard model after the annihilation of
 * the electrons and positrons; Mangano et al. 2005, arXiv:hep-ph/0506164, N_eff = 3.046). All
 * neutrinos are counted as radiation, the usual approximation for the early universe; today their
 * small masses make them matter, a share the matter density already contains.
 * @param {{ h0: number, temperature: number, neutrinos: number }} input The rate of expansion,
 *   1/s, the temperature, K, and the effective number of neutrino species.
 * @returns {{ photons: number, total: number }} The densities, in units of the critical density.
 */
export function radiationDensity({ h0, temperature, neutrinos }) {
  if (!(h0 > 0)) throw new RangeError(`h0 must be positive, got ${h0}`);
  if (!(temperature > 0))
    throw new RangeError(`the temperature must be positive, got ${temperature}`);
  if (!(neutrinos >= 0))
    throw new RangeError(`neutrino species cannot be negative, got ${neutrinos}`);
  const energy = (4 * STEFAN_BOLTZMANN * temperature ** 4) / SPEED_OF_LIGHT ** 3;
  const photons = (8 * Math.PI * NEWTON_G * energy) / (3 * h0 ** 2);
  return { photons, total: photons * (1 + (7 / 8) * (4 / 11) ** (4 / 3) * neutrinos) };
}
