import { describe, it, expect } from 'vitest';
import { ARCMINUTE, DEGREE, separation } from '../../../site/lib/physics/angles.js';
import {
  eclipticDirection,
  greenwichSiderealTime,
  horizontalAt,
  precessed,
  sunLongitude,
} from '../../../site/lib/physics/sky-position.js';
import { STARS } from '../../../site/lib/physics/sky-catalogue.js';

// Reference values: U.S. Naval Observatory, celestial navigation data for 48.7 N, 19.5 E,
// https://aa.usno.navy.mil/api/celnav, opened 2026-12-05. Altitudes are the computed ones,
// without refraction. "ARIES" is the Greenwich hour angle of the equinox.
const LATITUDE = 48.7 * DEGREE;
const LONGITUDE = 19.5 * DEGREE;
const J2000_NOON = Date.UTC(2000, 0, 1, 12);
const at = (month, day, hour) => (Date.UTC(2027, month - 1, day, hour) - J2000_NOON) / 1000;
const SUNSET = at(3, 15, 17);
const EVENING = at(3, 15, 19);
const MORNING = at(3, 16, 2);

const REFERENCE = [
  [SUNSET, 'dubhe', 46.2112, 42.3877],
  [SUNSET, 'alioth', 31.1761, 39.0948],
  [SUNSET, 'alkaid', 20.8186, 37.4624],
  [EVENING, 'dubhe', 60.2276, 46.0219],
  [EVENING, 'alioth', 45.2457, 50.8051],
  [EVENING, 'alkaid', 34.903, 52.8587],
  [MORNING, 'dubhe', 56.4847, 314.035],
  [MORNING, 'alioth', 70.9816, 302.9257],
  [MORNING, 'alkaid', 79.6412, 278.5591],
];
const VEGA = { ra: 279.23410832 * DEGREE, dec: 38.78299311 * DEGREE };

const apart = (a, b) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);

describe('positions over the horizon', () => {
  // The observatory gives the apparent sidereal time, which differs from the mean one by the
  // nutation, at most about 0.005 degrees.
  it.each([
    [SUNSET, 68.07547],
    [EVENING, 98.15761],
    [MORNING, 203.4451],
  ])('%#: turns the sky by the sidereal time', (time, aries) => {
    expect(apart(greenwichSiderealTime(time) / DEGREE, aries)).toBeLessThan(0.01);
  });

  // Tolerance 3 arcmin (0.05 degrees): proper motion since 1991, nutation and aberration are left out.
  it.each(REFERENCE)('%#: places %s as the observatory does', (time, id, altitude, azimuth) => {
    const found = horizontalAt(LATITUDE, LONGITUDE, precessed(STARS[id], time), time);
    expect(Math.abs(found.altitude / DEGREE - altitude)).toBeLessThan(0.05);
    expect(apart(found.azimuth / DEGREE, azimuth) * Math.cos(altitude * DEGREE)).toBeLessThan(0.05);
  });

  it('places Vega in the east before dawn', () => {
    const found = horizontalAt(LATITUDE, LONGITUDE, precessed(VEGA, MORNING), MORNING);
    expect(found.altitude / DEGREE).toBeCloseTo(48.983, 1);
    expect(found.azimuth / DEGREE).toBeCloseTo(82.06, 1);
  });

  // Tolerance 0.05 degrees: the Sun from the mean elements of the Earth-Moon barycentre.
  it('places the Sun as the observatory does, just below the western horizon', () => {
    const sun = eclipticDirection(sunLongitude(SUNSET), SUNSET);
    const found = horizontalAt(LATITUDE, LONGITUDE, sun, SUNSET);
    expect(Math.abs(found.altitude / DEGREE + 3.0258)).toBeLessThan(0.05);
    expect(apart(found.azimuth / DEGREE, 270.3642)).toBeLessThan(0.05);
  });

  it('keeps the separations of stars when it moves them to another year', () => {
    const before = separation(STARS.megrez, STARS.dubhe);
    const after = separation(precessed(STARS.megrez, EVENING), precessed(STARS.dubhe, EVENING));
    expect(Math.abs(after - before)).toBeLessThan(0.001 * ARCMINUTE);
    // Precession by 27 years moves a star by about a third of a degree.
    const moved = separation(STARS.dubhe, precessed(STARS.dubhe, EVENING));
    expect(moved / DEGREE).toBeGreaterThan(0.2);
    expect(moved / DEGREE).toBeLessThan(0.45);
  });

  it('keeps a point of the ecliptic at its distance from another along it', () => {
    const a = eclipticDirection(0.3, EVENING);
    const b = eclipticDirection(0.3 + Math.PI / 2, EVENING);
    expect(separation(a, b)).toBeCloseTo(Math.PI / 2, 10);
  });
});
