import { describe, it, expect } from 'vitest';
import {
  directionFrom,
  geocentricDirection,
  sunDirection,
  wrapAngle,
} from '../../../site/lib/physics/geocentric.js';
import { positionAt } from '../../../site/lib/physics/planets.js';
import { at } from '../_helpers/orbit.js';

const RAD = Math.PI / 180;

// JPL Horizons API, https://ssd.jpl.nasa.gov/api/horizons.api (DE441, mar099), opened
// 2026-12-04: COMMAND='499' CENTER='500@399' EPHEM_TYPE=VECTORS VEC_TABLE=1 VEC_CORR='NONE'
// REF_PLANE=ECLIPTIC REF_SYSTEM=ICRF OUT_UNITS='KM-S' TIME_TYPE=TDB, at 00:00. Longitude,
// latitude (deg) and distance (km) computed from the returned vectors.
const MARS = [
  [[2026, 11, 1], 138.2482, 1.5985, 214312551],
  [[2027, 1, 10], 160.0463, 3.5876, 126496018],
  [[2027, 2, 19], 150.6473, 4.4653, 101432486],
  [[2027, 4, 1], 140.5448, 3.2309, 124935079],
  [[2027, 5, 15], 149.7594, 1.7024, 177927171],
  [[2018, 7, 27], 303.9494, -6.4648, 57787478],
];

describe('geocentric direction of Mars against JPL Horizons', () => {
  // Tolerances 0.03 deg in longitude and 0.01 deg in latitude: JPL's nominal errors of the
  // elements (Mars 40 and 2 arcsec, Earth-Moon barycentre 20 and 8 arcsec, heliocentric),
  // enlarged as Mars comes near, and the barycentre standing in for the Earth's centre.
  // 100 000 km in distance as for SIM-001.
  it.each(MARS)('%j', ([y, m, d], longitude, latitude, distance) => {
    const got = geocentricDirection('mars', at(y, m, d));
    expect(Math.abs(got.longitude / RAD - longitude)).toBeLessThan(0.03);
    expect(Math.abs(got.latitude / RAD - latitude)).toBeLessThan(0.01);
    expect(Math.abs(got.distance / 1000 - distance)).toBeLessThan(100000);
  });
});

describe('geocentric direction: definitions', () => {
  const t = at(2027, 2, 19);

  it('Mars seen from the Earth is opposite to the Earth seen from Mars', () => {
    const there = directionFrom('earth', 'mars', t);
    const back = directionFrom('mars', 'earth', t);
    expect(Math.abs(wrapAngle(there.longitude - back.longitude - Math.PI))).toBeLessThan(1e-9);
    expect(Math.abs(there.latitude + back.latitude)).toBeLessThan(1e-9);
    expect(Math.abs(there.distance - back.distance)).toBeLessThan(1e-3);
  });

  it('the Sun lies opposite to the heliocentric direction of the Earth', () => {
    const [x, y] = positionAt('earth', t);
    const sun = sunDirection(t);
    expect(Math.abs(wrapAngle(sun.longitude - Math.atan2(y, x) - Math.PI))).toBeLessThan(1e-9);
  });

  it('longitude runs from 0 to 360 deg; angles wrap to a half turn either side of 0', () => {
    for (let k = 0; k < 40; k++) {
      const { longitude } = geocentricDirection('mars', t + k * 20 * 86400);
      expect(longitude).toBeGreaterThanOrEqual(0);
      expect(longitude).toBeLessThan(2 * Math.PI);
    }
    expect(wrapAngle(359 * RAD)).toBeCloseTo(-1 * RAD, 12);
    expect(wrapAngle(-359 * RAD)).toBeCloseTo(1 * RAD, 12);
    expect(wrapAngle(Math.PI)).toBeCloseTo(-Math.PI, 12);
  });

  it('rejects an unknown planet, the observer itself and dates outside the validity', () => {
    expect(() => geocentricDirection('vulcan', t)).toThrow(RangeError);
    expect(() => geocentricDirection('earth', t)).toThrow(RangeError);
    expect(() => geocentricDirection('mars', at(1799, 1, 1))).toThrow(RangeError);
  });
});
