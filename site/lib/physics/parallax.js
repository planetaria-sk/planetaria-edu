/**
 * Stellar parallax: the shift of a nearby star as the Earth goes round the Sun.
 * See docs/models/stellar-parallax.md.
 *
 * The Earth goes round a circle of 1 au. The star stands at a fixed place; its proper motion is
 * not modelled. `orbitAngle` is the heliocentric ecliptic longitude of the Earth minus the
 * ecliptic longitude of the star; `latitude` is the ecliptic latitude of the star. An offset is
 * the direction from the Earth to the star relative to the direction from the Sun to it, in the
 * plane tangent to the sky (radians for these tiny angles): `x` towards increasing ecliptic
 * longitude (east), `y` towards the north pole of the ecliptic.
 */
import {
  ASTRONOMICAL_UNIT,
  DAYS_PER_JULIAN_CENTURY,
  SECONDS_PER_DAY,
  SPEED_OF_LIGHT,
} from './constants.js';

/**
 * Light year, m: the way light goes in a Julian year of 365.25 days of 86400 s. Julian year,
 * day and speed of light from JPL Solar System Dynamics, "Astrodynamic Parameters",
 * https://ssd.jpl.nasa.gov/astro_par.html, opened 2026-12-05.
 */
export const LIGHT_YEAR = SPEED_OF_LIGHT * (DAYS_PER_JULIAN_CENTURY / 100) * SECONDS_PER_DAY;

/**
 * Obliquity of the ecliptic at J2000, rad: 23.43928 degrees. JPL Solar System Dynamics,
 * "Approximate Positions of the Planets", https://ssd.jpl.nasa.gov/planets/approx_pos.html,
 * opened 2026-12-05: "the obliquity at J2000 is 23.43928 degrees".
 */
const OBLIQUITY = (23.43928 * Math.PI) / 180;

/** The rule of the limits: a distance is measured when the uncertainty is a tenth of p or less. */
export const LIMIT_FACTOR = 10;

const POLE = Math.PI / 2;

/** @param {number} value @param {string} name */
function assertPositive(value, name) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive finite number, got ${value}`);
  }
}

/** @param {number} distance m @returns {number} The parallax angle p, rad: tan p = 1 au / d. */
export function parallaxAngle(distance) {
  if (!(distance > ASTRONOMICAL_UNIT)) {
    throw new RangeError(`a star lies beyond the orbit of the Earth, got ${distance} m`);
  }
  return Math.atan(ASTRONOMICAL_UNIT / distance);
}

/** @param {number} parallax rad @returns {number} m */
export function distanceOfParallax(parallax) {
  assertPositive(parallax, 'parallax');
  return ASTRONOMICAL_UNIT / Math.tan(parallax);
}

/** @param {number} latitude */
function assertLatitude(latitude) {
  if (!(Math.abs(latitude) <= POLE)) {
    throw new RangeError(`an ecliptic latitude lies between the poles, got ${latitude} rad`);
  }
}

/** @typedef {{ x: number, y: number }} Offset rad, east and north of the ecliptic */

/**
 * @param {{ distance: number, latitude: number, orbitAngle: number }} star distance in m
 * @returns {Offset}
 */
export function apparentOffset({ distance, latitude, orbitAngle }) {
  assertLatitude(latitude);
  if (!Number.isFinite(orbitAngle)) {
    throw new RangeError(`the orbit angle must be finite, got ${orbitAngle}`);
  }
  const ratio = Math.tan(parallaxAngle(distance));
  const along = 1 - ratio * Math.cos(orbitAngle) * Math.cos(latitude);
  return {
    x: (-ratio * Math.sin(orbitAngle)) / along,
    y: (ratio * Math.cos(orbitAngle) * Math.sin(latitude)) / along,
  };
}

/**
 * The path of one year, from orbit angle 0 round to it again.
 * @param {{ distance: number, latitude: number, samples: number }} options
 * @returns {Offset[]} `samples` + 1 points, the last on the first.
 */
export function yearlyPath({ distance, latitude, samples }) {
  if (!Number.isInteger(samples) || samples < 3) {
    throw new RangeError(`a path needs at least three samples, got ${samples}`);
  }
  return Array.from({ length: samples + 1 }, (_, i) =>
    apparentOffset({ distance, latitude, orbitAngle: (2 * Math.PI * i) / samples }),
  );
}

/** @param {number} latitude rad @returns {number} The short axis of the path over the long one. */
export function pathAxisRatio(latitude) {
  assertLatitude(latitude);
  return Math.abs(Math.sin(latitude));
}

/** @param {number} latitude rad @returns {'line' | 'ellipse' | 'circle'} */
export function pathShape(latitude) {
  const ratio = pathAxisRatio(latitude);
  if (ratio === 0) return 'line';
  return ratio === 1 ? 'circle' : 'ellipse';
}

/**
 * @param {number} ra Right ascension, rad (ICRS).
 * @param {number} dec Declination, rad (ICRS).
 * @returns {number} Ecliptic latitude, rad.
 */
export function eclipticLatitude(ra, dec) {
  const sine =
    Math.sin(dec) * Math.cos(OBLIQUITY) - Math.cos(dec) * Math.sin(OBLIQUITY) * Math.sin(ra);
  return Math.asin(Math.min(Math.max(sine, -1), 1));
}

/**
 * How far an instrument measures, under the one rule of the page.
 * @param {number} sigma The published typical uncertainty of its parallaxes, rad.
 */
export function instrumentLimit(sigma) {
  assertPositive(sigma, 'the uncertainty');
  const parallax = LIMIT_FACTOR * sigma;
  return { parallax, distance: distanceOfParallax(parallax) };
}

/** @param {number} parallax rad @param {number} sigma rad */
export const isMeasurable = (parallax, sigma) => parallax >= instrumentLimit(sigma).parallax;

/**
 * Where a star would stand if the orbit of the Earth were drawn with a given radius.
 * @param {number} distance m
 * @param {number} radius The drawn radius of the orbit, m.
 * @returns {number} The distance of the star on that drawing, m.
 */
export function orbitAsDrawn(distance, radius) {
  assertPositive(radius, 'the drawn radius');
  return (distance / ASTRONOMICAL_UNIT) * radius;
}
