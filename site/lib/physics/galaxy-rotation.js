/**
 * The rotation curve of the spiral galaxy NGC 3198 from a published mass model of two parts: a
 * thin exponential disc (the visible matter) and a spherical dark halo. Pure functions, SI units;
 * masses are given in solar masses. See docs/models/galaxy-rotation.md.
 *
 * Source of the model and its parameters: T. S. van Albada, J. N. Bahcall, K. Begeman,
 * R. Sancisi, "Distribution of dark matter in the spiral galaxy NGC 3198", Astrophysical Journal
 * 295, 305 (1985), https://articles.adsabs.harvard.edu/pdf/1985ApJ...295..305V, opened
 * 2026-12-04. The fit used is that of its Figure 4: the heaviest disc with which the halo keeps
 * a plausible shape.
 */

import { ASTRONOMICAL_UNIT, SUN_GM } from './constants.js';

/**
 * Kiloparsec, m. The parsec is exactly 648000/pi astronomical units (IAU 2015 Resolution B2,
 * note 4, https://arxiv.org/abs/1510.06262, opened 2026-12-04).
 */
export const KILOPARSEC = (1000 * 648000 * ASTRONOMICAL_UNIT) / Math.PI;

const PARSEC = KILOPARSEC / 1000;
/** The distance at which the paper states the density of the halo. */
const FIDUCIAL = 8 * KILOPARSEC;

export const NGC3198 = Object.freeze({
  /** Adopted by the paper (Hubble constant 75 km/s per Mpc), Mpc. */
  distanceMpc: 9.2,
  /** Total mass of the disc, solar masses. */
  discMass: 3.1e10,
  /** Scale length of the disc, equal to that of its light, m. */
  scaleLength: 2.68 * KILOPARSEC,
  /** `a` of the density law of the halo, m. */
  haloCore: 8.5 * KILOPARSEC,
  /** The exponent of that law. */
  haloExponent: 2.1,
  /** Density of the halo 8 kpc from the centre, solar masses per m^3. */
  haloDensityAt8: 0.004 / PARSEC ** 3,
  /** The outermost point of the measured curve: the radius of the share of dark matter, m. */
  shareRadius: 30 * KILOPARSEC,
  /** The distances the measured curve covers (0.25 to 11 arcmin, 1 arcmin = 2.68 kpc), m. */
  measured: Object.freeze({ from: 0.67 * KILOPARSEC, to: 29.48 * KILOPARSEC }),
});

/**
 * The planets of the comparison: mean distance from the Sun, m, and mean orbital speed, m/s.
 * NASA planetary fact sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/, opened
 * 2026-12-04.
 */
export const PLANETS = Object.freeze(
  /** @type {const} */ ([
    ['mercury', 57.9, 47.4],
    ['venus', 108.2, 35.0],
    ['earth', 149.6, 29.8],
    ['mars', 228.0, 24.1],
    ['jupiter', 778.5, 13.1],
    ['saturn', 1432.0, 9.7],
    ['uranus', 2867.0, 6.8],
    ['neptune', 4515.0, 5.4],
  ]).map(([key, millionKm, kmPerSecond]) =>
    Object.freeze({
      key,
      distance: Math.round(millionKm * 10) * 1e8,
      speed: Math.round(kmPerSecond * 10) * 100,
    }),
  ),
);

/** @param {number} value @param {string} name */
function checked(value, name) {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite number, zero or more, got ${value}`);
  }
  return value;
}

/**
 * Modified Bessel function of the first kind of integer order, from its integral
 * (https://dlmf.nist.gov/10.32.E3), by the trapezoidal rule.
 * @param {number} order @param {number} x
 */
export function besselI(order, x) {
  const n = 64;
  let sum = 0;
  for (let k = 0; k <= n; k++) {
    const angle = (Math.PI * k) / n;
    const value = Math.exp(x * Math.cos(angle)) * Math.cos(order * angle);
    sum += k === 0 || k === n ? value / 2 : value;
  }
  return sum / n;
}

/**
 * Modified Bessel function of the second kind, x > 0, from its integral
 * (https://dlmf.nist.gov/10.32.E9), by the trapezoidal rule, up to where the integrand has
 * fallen below exp(-40).
 * @param {number} order @param {number} x
 */
export function besselK(order, x) {
  const end = Math.acosh(1 + 40 / x);
  const n = 400;
  let sum = 0;
  for (let k = 0; k <= n; k++) {
    const t = (end * k) / n;
    const value = Math.exp(-x * Math.cosh(t)) * Math.cosh(order * t);
    sum += k === 0 || k === n ? value / 2 : value;
  }
  return (sum * end) / n;
}

/** Circular speed around a point mass, or outside a sphere of that mass. */
export function pointMassSpeed(/** @type {number} */ gm, /** @type {number} */ radius) {
  return Math.sqrt(gm / radius);
}

/**
 * Circular speed in the plane of the thin exponential disc, m/s (K. C. Freeman, Astrophysical
 * Journal 160, 811, 1970, equations 10 and 12): v^2 = 4 pi G S0 h y^2 [I0 K0 - I1 K1], y = r / 2h, S0 the central
 * surface density M / 2 pi h^2.
 * @param {number} radius m
 */
export function discSpeed(radius) {
  if (checked(radius, 'radius') === 0) return 0;
  const { discMass, scaleLength } = NGC3198;
  const y = radius / (2 * scaleLength);
  const bracket = besselI(0, y) * besselK(0, y) - besselI(1, y) * besselK(1, y);
  return Math.sqrt(((2 * discMass * SUN_GM) / scaleLength) * y * y * bracket);
}

/** Mass of the disc inside a radius, solar masses. @param {number} radius m */
export function discMassInside(radius) {
  const x = checked(radius, 'radius') / NGC3198.scaleLength;
  return NGC3198.discMass * (1 - (1 + x) * Math.exp(-x));
}

/**
 * Density of the documented halo, solar masses per m^3: proportional to
 * 1 / (a^g + r^g), equation (1) of the paper.
 * @param {number} radius m
 */
export function haloDensity(radius) {
  const { haloCore: a, haloExponent: g, haloDensityAt8 } = NGC3198;
  return (haloDensityAt8 * (a ** g + FIDUCIAL ** g)) / (a ** g + checked(radius, 'radius') ** g);
}

/**
 * Mass of the halo inside a radius, solar masses: the integral of the density over spheres, by
 * Simpson's rule.
 * @param {number} radius m
 * @param {number} [amount] The halo as a multiple of the documented one.
 */
export function haloMassInside(radius, amount = 1) {
  checked(radius, 'radius');
  checked(amount, 'amount');
  const n = 400;
  let sum = 0;
  for (let k = 0; k <= n; k++) {
    const r = (radius * k) / n;
    const weight = k === 0 || k === n ? 1 : k % 2 ? 4 : 2;
    sum += weight * haloDensity(r) * r * r;
  }
  return (amount * 4 * Math.PI * sum * radius) / n / 3;
}

/** @param {number} radius m @param {number} [amount] */
export function haloSpeed(radius, amount = 1) {
  if (checked(radius, 'radius') === 0) return 0;
  return pointMassSpeed(haloMassInside(radius, amount) * SUN_GM, radius);
}

/** The speed of both parts together, m/s. @param {number} radius m @param {number} amount */
export function totalSpeed(radius, amount) {
  return Math.hypot(discSpeed(radius), haloSpeed(radius, amount));
}

/**
 * The mass that, spread as spheres, would hold a circular orbit of this speed: v^2 r / G,
 * solar masses. For the flat disc it is not exactly the mass inside.
 * @param {number} speed m/s @param {number} radius m
 */
export function massFromSpeed(speed, radius) {
  return (speed * speed * radius) / SUN_GM;
}

/** Share of dark matter in the mass inside 30 kpc, 0 to 1. @param {number} amount */
export function darkShare(amount) {
  const halo = haloMassInside(NGC3198.shareRadius, amount);
  return halo / (halo + discMassInside(NGC3198.shareRadius));
}

/** Time of one circular orbit, s. @param {number} radius m @param {number} speed m/s */
export function orbitalPeriod(radius, speed) {
  if (!(speed > 0)) throw new RangeError(`an orbit needs a speed, got ${speed}`);
  return (2 * Math.PI * checked(radius, 'radius')) / speed;
}
