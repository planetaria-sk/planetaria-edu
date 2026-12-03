/**
 * Positions of the Earth (Earth-Moon barycentre) and Mars from mean Keplerian elements.
 *
 * Source: JPL, "Approximate Positions of the Planets", Table 1 (valid 1800 AD to 2050 AD, mean
 * ecliptic and equinox of J2000), https://ssd.jpl.nasa.gov/planets/approx_pos.html, opened
 * 2026-12-02. See docs/models/kepler-orbits.md.
 *
 * Time is in seconds from J2000.0 (JD 2451545.0) on the ephemeris time scale (TDB).
 * Positions are heliocentric ecliptic coordinates in metres.
 */

import { ASTRONOMICAL_UNIT, DAYS_PER_JULIAN_CENTURY, SECONDS_PER_DAY } from './constants.js';
import { orbitalPlanePosition, toEcliptic } from './kepler.js';

const RAD = Math.PI / 180;
const CENTURY = DAYS_PER_JULIAN_CENTURY * SECONDS_PER_DAY;

// 1800-01-01 00:00 and 2051-01-01 00:00, in seconds from J2000.0. The upper limit includes the
// year 2050, so that a signal sent just before 2050-01-01 can be followed to its arrival.
const VALID_FROM = -6311390400;
const VALID_TO = 1609416000;

/** Each element as [value at J2000, rate per Julian century]; au and degrees. */
const TABLE = {
  earth: {
    semiMajorAxis: [1.00000261, 0.00000562],
    eccentricity: [0.01671123, -0.00004392],
    inclination: [-0.00001531, -0.01294668],
    meanLongitude: [100.46457166, 35999.37244981],
    perihelionLongitude: [102.93768193, 0.32327364],
    node: [0.0, 0.0],
  },
  mars: {
    semiMajorAxis: [1.52371034, 0.00001847],
    eccentricity: [0.0933941, 0.00007882],
    inclination: [1.84969142, -0.00813131],
    meanLongitude: [-4.55343205, 19140.30268499],
    perihelionLongitude: [-23.94362959, 0.44441088],
    node: [49.55953891, -0.29257343],
  },
};

/** @typedef {'earth' | 'mars'} Planet */

/**
 * The elements of a planet at a time.
 * @param {Planet} planet
 * @param {number} time
 * @returns {{ semiMajorAxis: number, eccentricity: number, inclination: number,
 *   meanLongitude: number, perihelionLongitude: number, node: number }} Metres and radians.
 */
export function elementsAt(planet, time) {
  if (!Object.hasOwn(TABLE, planet)) throw new RangeError(`unknown planet "${planet}"`);
  if (!(time >= VALID_FROM && time <= VALID_TO)) {
    throw new RangeError(`time is outside the validity of the elements (1800 to 2050): ${time}`);
  }
  const row = TABLE[planet];
  const T = time / CENTURY;
  /** @param {number[]} element */
  const value = ([base, rate]) => base + rate * T;
  return {
    semiMajorAxis: value(row.semiMajorAxis) * ASTRONOMICAL_UNIT,
    eccentricity: value(row.eccentricity),
    inclination: value(row.inclination) * RAD,
    meanLongitude: value(row.meanLongitude) * RAD,
    perihelionLongitude: value(row.perihelionLongitude) * RAD,
    node: value(row.node) * RAD,
  };
}

/**
 * @param {ReturnType<typeof elementsAt>} elements
 * @param {number} meanAnomaly
 */
function onOrbit(elements, meanAnomaly) {
  const { semiMajorAxis, eccentricity, inclination, perihelionLongitude, node } = elements;
  return toEcliptic(orbitalPlanePosition({ semiMajorAxis, eccentricity, meanAnomaly }), {
    inclination,
    argumentOfPerihelion: perihelionLongitude - node,
    node,
  });
}

/**
 * @param {Planet} planet
 * @param {number} time
 * @returns {number[]} Heliocentric ecliptic position [x, y, z] in metres.
 */
export function positionAt(planet, time) {
  const elements = elementsAt(planet, time);
  return onOrbit(elements, elements.meanLongitude - elements.perihelionLongitude);
}

/**
 * Points along the whole orbit, from the same elements as the planet's position.
 * @param {Planet} planet
 * @param {number} time Epoch of the elements.
 * @param {number} segments
 * @returns {number[][]} segments + 1 points; the last closes the ellipse.
 */
export function orbitPoints(planet, time, segments) {
  const elements = elementsAt(planet, time);
  return Array.from({ length: segments + 1 }, (_, i) =>
    onOrbit(elements, (2 * Math.PI * i) / segments),
  );
}
