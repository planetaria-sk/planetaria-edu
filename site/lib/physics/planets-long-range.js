/**
 * The Earth (Earth-Moon barycentre) and Jupiter in the year 1610, from the long-range mean
 * Keplerian elements. It stands beside `planets.js`, whose elements start in 1800.
 *
 * Source: JPL, "Approximate Positions of the Planets", Table 2a (valid 3000 BC to 3000 AD, mean
 * ecliptic and equinox of J2000) with the additional terms of Table 2b for Jupiter,
 * https://ssd.jpl.nasa.gov/planets/approx_pos.html, opened 2026-12-04. Only the two bodies and
 * the one year the page on Jupiter's moons needs are served. See docs/models/jupiter-moons.md.
 *
 * Time is in seconds from J2000.0 on the ephemeris time scale; positions are heliocentric
 * ecliptic coordinates in metres.
 */

import { ASTRONOMICAL_UNIT, DAYS_PER_JULIAN_CENTURY, SECONDS_PER_DAY } from './constants.js';
import { orbitalPlanePosition, toEcliptic } from './kepler.js';

const RAD = Math.PI / 180;
const CENTURY = DAYS_PER_JULIAN_CENTURY * SECONDS_PER_DAY;

// 1609-12-31 00:00, a day early so that light which arrives in the first hour of 1610 can be
// followed back, and 1611-01-01 00:00, in seconds from J2000.0.
const VALID_FROM = -12307291200;
const VALID_TO = -12275668800;

/**
 * Each element as [value at J2000, rate per Julian century]; au and degrees. `extra` holds
 * b, c, s and f of Table 2b: the mean anomaly gains b T^2 + c cos(f T) + s sin(f T).
 */
const TABLE = {
  earth: {
    semiMajorAxis: [1.00000018, -0.00000003],
    eccentricity: [0.01673163, -0.00003661],
    inclination: [-0.00054346, -0.01337178],
    meanLongitude: [100.46691572, 35999.37306329],
    perihelionLongitude: [102.93005885, 0.3179526],
    node: [-5.11260389, -0.24123856],
    extra: [0, 0, 0, 0],
  },
  jupiter: {
    semiMajorAxis: [5.20248019, -0.00002864],
    eccentricity: [0.0485359, 0.00018026],
    inclination: [1.29861416, -0.00322699],
    meanLongitude: [34.33479152, 3034.90371757],
    perihelionLongitude: [14.27495244, 0.18199196],
    node: [100.29282654, 0.13024619],
    extra: [-0.00012452, 0.0606406, -0.35635438, 38.35125],
  },
};

/** @typedef {'earth' | 'jupiter'} LongRangePlanet */

/**
 * The elements of a planet at a time, with the mean anomaly including the additional terms.
 * @param {LongRangePlanet} planet
 * @param {number} time
 * @returns {{ semiMajorAxis: number, eccentricity: number, inclination: number,
 *   meanAnomaly: number, perihelionLongitude: number, node: number }} Metres and radians.
 */
export function longRangeElementsAt(planet, time) {
  if (!Object.hasOwn(TABLE, planet)) throw new RangeError(`no long-range elements for "${planet}"`);
  if (!(time >= VALID_FROM && time < VALID_TO)) {
    throw new RangeError(`the long-range elements are served for the year 1610 only: ${time}`);
  }
  const row = TABLE[planet];
  const T = time / CENTURY;
  /** @param {number[]} element */
  const value = ([base, rate]) => base + rate * T;
  const [b, c, s, f] = row.extra;
  const perihelion = value(row.perihelionLongitude);
  const anomaly =
    value(row.meanLongitude) -
    perihelion +
    b * T * T +
    c * Math.cos(f * T * RAD) +
    s * Math.sin(f * T * RAD);
  return {
    semiMajorAxis: value(row.semiMajorAxis) * ASTRONOMICAL_UNIT,
    eccentricity: value(row.eccentricity),
    inclination: value(row.inclination) * RAD,
    meanAnomaly: anomaly * RAD,
    perihelionLongitude: perihelion * RAD,
    node: value(row.node) * RAD,
  };
}

/**
 * @param {LongRangePlanet} planet
 * @param {number} time
 * @returns {number[]} Heliocentric ecliptic position [x, y, z] in metres.
 */
export function longRangePositionAt(planet, time) {
  const { semiMajorAxis, eccentricity, inclination, meanAnomaly, perihelionLongitude, node } =
    longRangeElementsAt(planet, time);
  return toEcliptic(orbitalPlanePosition({ semiMajorAxis, eccentricity, meanAnomaly }), {
    inclination,
    argumentOfPerihelion: perihelionLongitude - node,
    node,
  });
}
