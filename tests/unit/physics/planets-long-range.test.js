import { describe, it, expect } from 'vitest';
import {
  longRangeElementsAt,
  longRangePositionAt,
} from '../../../site/lib/physics/planets-long-range.js';
import { ASTRONOMICAL_UNIT } from '../../../site/lib/physics/constants.js';
import { timeOfDate } from '../../../site/lib/core/calendar.js';

// JPL Horizons, heliocentric vectors in the ecliptic and equinox of J2000 (CENTER='500@10',
// COMMAND='5' for the Jupiter barycentre and '3' for the Earth-Moon barycentre,
// REF_PLANE=ECLIPTIC, times TDB), https://ssd.jpl.nasa.gov/api/horizons.api, opened 2026-12-04.
// km.
const REFERENCE = [
  {
    date: [1610, 1, 7],
    hours: 17,
    jupiter: [7.655213218156143e7, 7.610808599890528e8, -4.679719415139437e6],
    earth: [-5.713153482812835e7, 1.355728731516322e8, 1.167602367451042e5],
  },
  {
    date: [1610, 1, 15],
    hours: 17,
    jupiter: [6.745849586316834e7, 7.623499850829704e8, -4.479635140209019e6],
    earth: [-7.581470436764105e7, 1.261868181691189e8, 1.071922232757658e5],
  },
  {
    date: [1610, 6, 1],
    hours: 0,
    jupiter: [-8.787374314750186e7, 7.67446702486923e8, -9.974790696659684e5],
    earth: [-3.787902516972417e7, -1.470545900637853e8, -1.331580830779001e5],
  },
];

// Nominal errors of Table 2a (3000 BC to 3000 AD) on the same page as the elements, heliocentric
// longitude and latitude (arcsec) and distance (km). The tolerance of each check is that error.
const NOMINAL = {
  jupiter: { longitude: 600, latitude: 100, distance: 1000000 },
  earth: { longitude: 40, latitude: 15, distance: 15000 },
};

const ARCSEC = (180 * 3600) / Math.PI;
const spherical = ([x, y, z]) => ({
  longitude: Math.atan2(y, x) * ARCSEC,
  latitude: Math.atan2(z, Math.hypot(x, y)) * ARCSEC,
  distance: Math.hypot(x, y, z),
});

describe('physics: the long-range elements of the Earth and Jupiter, for 1610', () => {
  for (const { date, hours, ...bodies } of REFERENCE) {
    for (const planet of /** @type {const} */ (['jupiter', 'earth'])) {
      it(`${planet} on ${date.join('-')} lies within the nominal errors of the table`, () => {
        const time = timeOfDate(date[0], date[1], date[2]) + hours * 3600;
        const model = spherical(longRangePositionAt(planet, time).map((m) => m / 1000));
        const real = spherical(bodies[planet]);
        expect(Math.abs(model.longitude - real.longitude)).toBeLessThan(NOMINAL[planet].longitude);
        expect(Math.abs(model.latitude - real.latitude)).toBeLessThan(NOMINAL[planet].latitude);
        expect(Math.abs(model.distance - real.distance)).toBeLessThan(NOMINAL[planet].distance);
      });
    }
  }

  it('gives the elements as the page tabulates them, at the epoch J2000', () => {
    // Direct evaluation is refused outside 1610, so the table's J2000 values are recovered from
    // two instants of that year and the linear rates.
    const t0 = timeOfDate(1610, 1, 1);
    const T = t0 / (36525 * 86400);
    const e = longRangeElementsAt('jupiter', t0);
    expect(e.semiMajorAxis / ASTRONOMICAL_UNIT).toBeCloseTo(5.20248019 - 0.00002864 * T, 9);
    expect(e.eccentricity).toBeCloseTo(0.0485359 + 0.00018026 * T, 9);
  });

  it('serves the year 1610 only, with a day before it for the light time', () => {
    expect(() => longRangePositionAt('jupiter', timeOfDate(1609, 12, 31))).not.toThrow();
    expect(() => longRangePositionAt('jupiter', timeOfDate(1609, 12, 30))).toThrow(RangeError);
    expect(() => longRangePositionAt('earth', timeOfDate(1611, 1, 2))).toThrow(RangeError);
    expect(() => longRangePositionAt('earth', timeOfDate(2000, 1, 1))).toThrow(RangeError);
    expect(() => longRangePositionAt('earth', Number.NaN)).toThrow(RangeError);
  });

  it('refuses a planet it has no row for', () => {
    expect(() => longRangePositionAt(/** @type {any} */ ('mars'), timeOfDate(1610, 1, 7))).toThrow(
      RangeError,
    );
  });
});
