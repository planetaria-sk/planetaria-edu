import { describe, it, expect } from 'vitest';
import { elementsAt, positionAt, orbitPoints } from '../../../site/lib/physics/planets.js';
import { AU, DAY, at, norm } from '../_helpers/orbit.js';

const RAD = Math.PI / 180;

// JPL, "Approximate Positions of the Planets", Table 1, valid 1800 AD to 2050 AD,
// https://ssd.jpl.nasa.gov/planets/approx_pos.html (opened 2026-12-02).
// [value at J2000, rate per Julian century]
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

describe('planet elements: the JPL table', () => {
  for (const [planet, row] of Object.entries(TABLE)) {
    it(`${planet}: at J2000 and one century earlier`, () => {
      for (const T of [0, -1]) {
        const got = elementsAt(planet, T * 36525 * DAY);
        const value = (name) => row[name][0] + row[name][1] * T;
        expect(got.semiMajorAxis / AU).toBeCloseTo(value('semiMajorAxis'), 11);
        expect(got.eccentricity).toBeCloseTo(value('eccentricity'), 11);
        for (const name of ['inclination', 'meanLongitude', 'perihelionLongitude', 'node']) {
          expect(got[name], name).toBeCloseTo(value(name) * RAD, 8);
        }
      }
    });
  }

  it('rejects an unknown planet and dates outside 1800 to 2050', () => {
    expect(() => elementsAt('vulcan', 0)).toThrow(RangeError);
    expect(() => elementsAt('mars', at(1799, 12, 31))).toThrow(RangeError);
    expect(() => elementsAt('mars', at(2051, 1, 2))).toThrow(RangeError);
    expect(() => elementsAt('mars', NaN)).toThrow(RangeError);
    // A signal sent just before 2050-01-01 may arrive shortly after it (amendment A5).
    expect(elementsAt('mars', at(2050, 1, 1, 1)).eccentricity).toBeGreaterThan(0.09);
  });
});

/** Smallest and largest heliocentric distance over about one Mars orbit from 2000. */
function apsides(planet) {
  let min = Infinity;
  let max = 0;
  for (let t = at(2000, 1, 1); t < at(2002, 1, 1); t += 0.05 * DAY) {
    const r = norm(positionAt(planet, t));
    min = Math.min(min, r);
    max = Math.max(max, r);
  }
  return { min: min / 1000, max: max / 1000 };
}

// NASA planetary fact sheets, https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html
// and .../marsfact.html (opened 2026-12-02), in km.
describe('planet positions: perihelion and aphelion', () => {
  // Tolerance 10 000 km: JPL's nominal 6 000 km distance error for the barycentre plus margin.
  it('Earth: 147.095 and 152.100 million km', () => {
    const { min, max } = apsides('earth');
    expect(Math.abs(min - 147.095e6)).toBeLessThan(10000);
    expect(Math.abs(max - 152.1e6)).toBeLessThan(10000);
  });

  // Tolerance 50 000 km: JPL's nominal 25 000 km, and the fact sheet's own J2000 a and e give
  // an aphelion about 32 000 km below the one it lists.
  it('Mars: 206.650 and 249.261 million km', () => {
    const { min, max } = apsides('mars');
    expect(Math.abs(min - 206.65e6)).toBeLessThan(50000);
    expect(Math.abs(max - 249.261e6)).toBeLessThan(50000);
  });
});

/** Days per revolution, measured from positions: time to return to the same ecliptic longitude. */
function measuredPeriod(planet, nominal, revolutions) {
  const longitude = (t) => {
    const p = positionAt(planet, t);
    return Math.atan2(p[1], p[0]);
  };
  const start = 0;
  const target = longitude(start);
  const ahead = (t) => Math.atan2(Math.sin(longitude(t) - target), Math.cos(longitude(t) - target));
  let lo = start + (revolutions * nominal - 20) * DAY;
  let hi = start + (revolutions * nominal + 20) * DAY;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (ahead(mid) < 0) lo = mid;
    else hi = mid;
  }
  return (lo - start) / revolutions / DAY;
}

// Sidereal periods from the fact sheets above. Tolerance 0.005 d: the sheets round to 0.001 d,
// and a period measured from positions includes the slow motion of the perihelion.
describe('planet positions: orbital periods', () => {
  it('Earth: 365.256 d', () => {
    expect(Math.abs(measuredPeriod('earth', 365.256, 5) - 365.256)).toBeLessThan(0.005);
  });

  it('Mars: 686.980 d', () => {
    expect(Math.abs(measuredPeriod('mars', 686.98, 5) - 686.98)).toBeLessThan(0.005);
  });
});

describe('planet orbits for drawing', () => {
  it('are sampled from the same elements: a closed ellipse that contains the planet', () => {
    const t = at(2027, 1, 1);
    const points = orbitPoints('mars', t, 3600);
    expect(points).toHaveLength(3601);
    points[0].forEach((x, i) => expect(Math.abs(x - points.at(-1)[i])).toBeLessThan(1));
    const p = positionAt('mars', t);
    const nearest = Math.min(...points.map((q) => norm(q.map((x, i) => x - p[i]))));
    // Half the spacing of 3600 points on an orbit of about 1.4e12 m.
    expect(nearest).toBeLessThan(2.5e8);
  });
});
