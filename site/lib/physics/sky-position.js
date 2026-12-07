/**
 * Where the sky stands for an observer at a time (SIM-014): sidereal time, precession, altitude
 * and azimuth, and the place of the Sun. Pure functions. Angles in radians; times in seconds
 * from J2000.0 (2000-01-01 12:00), universal time; the difference from the time scale of the
 * planetary elements, about a minute, is neglected. Proper motion, nutation, aberration,
 * refraction and parallax are left out. See docs/models/sky-angles.md.
 */
import { ARCSECOND, DEGREE, horizontalPosition } from './angles.js';
import { DAYS_PER_JULIAN_CENTURY, SECONDS_PER_DAY } from './constants.js';
import { positionAt } from './planets.js';

/** @typedef {import('./angles.js').Direction} Direction */

const TURN = 2 * Math.PI;
/**
 * Obliquity of the ecliptic at J2000, degrees, from the JPL page of the planetary elements
 * (planets.js), and its change, 46.8 arcsec a century (https://en.wikipedia.org/wiki/Axial_tilt).
 */
const OBLIQUITY = Object.freeze({ j2000: 23.43928 * DEGREE, rate: -46.8 * ARCSECOND });
/**
 * General precession in ecliptic longitude, arcsec: 5028.796195 T + 1.1054348 T^2, with T in
 * Julian centuries from J2000 (IAU 2006), https://en.wikipedia.org/wiki/Axial_precession,
 * opened 2026-12-05.
 */
const PRECESSION = Object.freeze({ linear: 5028.796195, square: 1.1054348 });

const centuries = (/** @type {number} */ time) =>
  time / (SECONDS_PER_DAY * DAYS_PER_JULIAN_CENTURY);
const turned = (/** @type {number} */ angle) => ((angle % TURN) + TURN) % TURN;

/**
 * Greenwich mean sidereal time as an angle. U.S. Naval Observatory, "Computing Approximate
 * Sidereal Time", https://aa.usno.navy.mil/faq/GAST, opened 2026-12-05.
 * @param {number} time
 */
export function greenwichSiderealTime(time) {
  const days = time / SECONDS_PER_DAY;
  // Whole days to the previous midnight, and the hours since.
  const midnight = Math.floor(days + 0.5) - 0.5;
  const hours = (days - midnight) * 24;
  const T = centuries(time);
  const sidereal = 6.697375 + 0.065709824279 * midnight + 1.0027379 * hours + 0.0000258 * T * T;
  return turned(sidereal * 15 * DEGREE);
}

/** @param {number} time */
export const obliquityAt = (time) => OBLIQUITY.j2000 + OBLIQUITY.rate * centuries(time);

/** @param {number} time The shift of the equinox since J2000 along the ecliptic. */
const precessionAt = (time) => {
  const T = centuries(time);
  return (PRECESSION.linear * T + PRECESSION.square * T * T) * ARCSECOND;
};

/**
 * @param {number} longitude @param {number} latitude Ecliptic. @param {number} obliquity
 * @returns {Direction}
 */
function toEquator(longitude, latitude, obliquity) {
  const [c, s] = [Math.cos(obliquity), Math.sin(obliquity)];
  return {
    ra: turned(Math.atan2(Math.sin(longitude) * c - Math.tan(latitude) * s, Math.cos(longitude))),
    dec: Math.asin(Math.sin(latitude) * c + Math.cos(latitude) * s * Math.sin(longitude)),
  };
}

/**
 * A direction of the catalogue (equator and equinox of J2000) on those of the date: turned
 * along the ecliptic by the precession. The motion of the ecliptic itself is left out.
 * @param {Direction} direction @param {number} time @returns {Direction}
 */
export function precessed({ ra, dec }, time) {
  const [c, s] = [Math.cos(OBLIQUITY.j2000), Math.sin(OBLIQUITY.j2000)];
  const longitude = Math.atan2(Math.sin(ra) * c + Math.tan(dec) * s, Math.cos(ra));
  const latitude = Math.asin(Math.sin(dec) * c - Math.cos(dec) * s * Math.sin(ra));
  return toEquator(longitude + precessionAt(time), latitude, obliquityAt(time));
}

/**
 * The ecliptic longitude of the Sun, on the equinox of the date, from the mean elements of the
 * Earth-Moon barycentre (planets.js).
 * @param {number} time
 */
export function sunLongitude(time) {
  const [x, y] = positionAt('earth', time);
  return turned(Math.atan2(-y, -x) + precessionAt(time));
}

/**
 * The point of the ecliptic of the date at a longitude.
 * @param {number} longitude @param {number} time
 */
export const eclipticDirection = (longitude, time) => toEquator(longitude, 0, obliquityAt(time));

/**
 * Altitude and azimuth (from north through east) of a direction of the date.
 * @param {number} latitude @param {number} longitude Of the observer, east positive.
 * @param {Direction} direction @param {number} time
 */
export const horizontalAt = (latitude, longitude, { ra, dec }, time) =>
  horizontalPosition(latitude, dec, greenwichSiderealTime(time) + longitude - ra);
