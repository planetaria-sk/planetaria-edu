import { describe, it, expect } from 'vitest';
import {
  LIGHT_YEAR,
  LIMIT_FACTOR,
  apparentOffset,
  distanceOfParallax,
  eclipticLatitude,
  instrumentLimit,
  isMeasurable,
  orbitAsDrawn,
  parallaxAngle,
  pathAxisRatio,
  pathShape,
  yearlyPath,
} from '../../../site/lib/physics/parallax.js';
import { INSTRUMENTS, STARS } from '../../../site/lib/physics/parallax-data.js';
import { ASTRONOMICAL_UNIT, PARSEC } from '../../../site/lib/physics/constants.js';

// Angles of the references, from their definition: a degree is pi/180 rad, 3600 arcseconds.
const DEG = Math.PI / 180;
const ARCSEC = DEG / 3600;
const MAS = ARCSEC / 1000;
const near = (value, expected, relative) =>
  expect(Math.abs(value / expected - 1)).toBeLessThanOrEqual(relative);

describe('the parsec and the light year', () => {
  // IAU 2015 Resolution B2, note 4 (arXiv:1510.06262, opened 2026-12-05): "The parsec is
  // defined as exactly (648 000/pi) au" and "corresponds to 3.085 677 581 ... x 10^16 m".
  it('one parsec is 648000/pi au, 3.085677581e16 m', () => {
    near(PARSEC / ASTRONOMICAL_UNIT, 206264.80624709636, 1e-14);
    near(PARSEC, 3.085677581e16, 1e-9);
  });

  // JPL Solar System Dynamics, "Astrodynamic Parameters" (opened 2026-12-05): Julian year
  // 365.25 d, d = 86400 s, c = 299792458 m/s. The product is exact.
  it('a light year is the way light goes in a Julian year', () => {
    expect(LIGHT_YEAR).toBe(9460730472580800);
  });
});

describe('the parallax angle (SIM-013.3)', () => {
  // Definition of the parsec. tan p = 1 au / d differs from p = 1 au / d by 8e-12 here.
  it('is one arcsecond at one parsec', () => {
    near(parallaxAngle(PARSEC), ARCSEC, 1e-11);
  });

  it('satisfies tan p = 1 au / d', () => {
    near(Math.tan(parallaxAngle(3 * ASTRONOMICAL_UNIT)), 1 / 3, 1e-14);
  });

  // p = 1/d (arcsec, pc) over the whole slider, tolerance far above the 3e-11 of the tangent.
  it('is 1/d in arcseconds and parsecs from the nearest star to 10 000 pc', () => {
    for (const parsecs of [1.30197, 3.5, 10, 87.7, 103, 2222, 3333, 10000]) {
      near(parallaxAngle(parsecs * PARSEC), ARCSEC / parsecs, 1e-10);
    }
  });

  it('gives the distance back', () => {
    near(distanceOfParallax(parallaxAngle(7 * PARSEC)), 7 * PARSEC, 1e-14);
  });

  it('refuses a distance inside the orbit and an angle that is not positive', () => {
    expect(() => parallaxAngle(ASTRONOMICAL_UNIT)).toThrow(RangeError);
    expect(() => parallaxAngle(Number.NaN)).toThrow(RangeError);
    expect(() => distanceOfParallax(0)).toThrow(RangeError);
  });
});

describe('the apparent offset of the star (SIM-013.3, .4)', () => {
  const distance = 5 * PARSEC;
  const p = ARCSEC / 5;
  const at = (orbitAngle, latitude) => apparentOffset({ distance, latitude, orbitAngle });

  // A circle of 1 au seen against a star 1e6 au away: the first order is exact to 1e-6.
  it('goes opposite to the Earth along the ecliptic, and up with it at the pole side', () => {
    const quarter = at(Math.PI / 2, 40 * DEG);
    near(quarter.x, -p, 1e-6);
    expect(Math.abs(quarter.y)).toBeLessThan(p * 1e-5);
    const start = at(0, 40 * DEG);
    expect(start.x).toBeCloseTo(0, 15);
    near(start.y, p * Math.sin(40 * DEG), 1e-5);
  });

  it('is the direction from the Earth relative to the direction from the Sun', () => {
    // Computed here from the two position vectors, in units of au.
    const d = 5 * (PARSEC / ASTRONOMICAL_UNIT);
    const [beta, theta] = [33 * DEG, 2.1];
    const v = [d * Math.cos(beta) - Math.cos(theta), -Math.sin(theta), d * Math.sin(beta)];
    const along = v[0] * Math.cos(beta) + v[2] * Math.sin(beta);
    const north = -v[0] * Math.sin(beta) + v[2] * Math.cos(beta);
    const offset = at(theta, beta);
    near(offset.x, v[1] / along, 1e-9);
    near(offset.y, north / along, 1e-9);
  });

  // Requirement: "axis ratio equals the sine of the star's ecliptic latitude". The second order
  // of the projection is p, here 1e-6.
  it('traces a line, an ellipse or a circle, of axis ratio sin(latitude)', () => {
    for (const degrees of [0, 12, 30, 61.7, -44.8, 90]) {
      const path = yearlyPath({ distance, latitude: degrees * DEG, samples: 360 });
      const half = (key) =>
        (Math.max(...path.map((q) => q[key])) - Math.min(...path.map((q) => q[key]))) / 2;
      near(half('x'), p, 1e-5);
      expect(half('y') / half('x')).toBeCloseTo(Math.abs(Math.sin(degrees * DEG)), 5);
      expect(pathAxisRatio(degrees * DEG)).toBeCloseTo(Math.abs(Math.sin(degrees * DEG)), 15);
    }
  });

  it('names the shape', () => {
    expect(pathShape(0)).toBe('line');
    expect(pathShape(45 * DEG)).toBe('ellipse');
    expect(pathShape(-90 * DEG)).toBe('circle');
  });

  it('closes after a year, with the first sample repeated at the end', () => {
    const path = yearlyPath({ distance, latitude: 1, samples: 4 });
    expect(path).toHaveLength(5);
    expect(path[4].x).toBeCloseTo(path[0].x, 15);
    expect(path[4].y).toBeCloseTo(path[0].y, 15);
  });

  // Requirement: "Angle between the two lines of sight six months apart: 2 p", for a baseline
  // perpendicular to the direction of the star.
  it('differs by 2p between the two positions six months apart', () => {
    for (const latitude of [0, 50 * DEG, 90 * DEG]) {
      const first = at(Math.PI / 2, latitude);
      const second = at((3 * Math.PI) / 2, latitude);
      near(Math.hypot(second.x - first.x, second.y - first.y), 2 * p, 1e-10);
    }
  });

  it('refuses latitudes beyond the poles and fewer than three samples', () => {
    expect(() => at(0, 2)).toThrow(RangeError);
    expect(() => at(Number.NaN, 0)).toThrow(RangeError);
    expect(() => yearlyPath({ distance, latitude: 0, samples: 2 })).toThrow(RangeError);
  });
});

describe('the ecliptic latitude of a catalogue position', () => {
  const OBLIQUITY_DEG = 23.43928;
  it('is 90 degrees at the pole of the ecliptic and 0 at the equinox', () => {
    near(eclipticLatitude(270 * DEG, (90 - OBLIQUITY_DEG) * DEG), 90 * DEG, 1e-7);
    expect(eclipticLatitude(0, 0)).toBeCloseTo(0, 15);
  });

  it('is minus the obliquity for the equator at 6 h', () => {
    near(eclipticLatitude(90 * DEG, 0), -OBLIQUITY_DEG * DEG, 1e-12);
  });
});

describe('the preset stars (SIM-013.5)', () => {
  // VizieR, opened 2026-12-05: Gaia DR3 (I/355/gaiadr3) and, for Vega, Hipparcos
  // (I/239/hip_main). Tolerance zero: the module holds the published digits.
  it('carry the published parallaxes, nearest first', () => {
    expect(STARS.map((s) => [s.id, s.parallax / MAS, s.error / MAS])).toEqual(
      [
        ['proxima', 768.0665, 0.0499],
        ['cyg61', 285.9949, 0.0599],
        ['vega', 128.93, 0.55],
        ['delCep', 3.5551, 0.1475],
        ['rsPup', 0.5693, 0.0172],
      ].map(([id, a, b]) => [id, expect.closeTo(a, 9), expect.closeTo(b, 9)]),
    );
  });

  it('put the nearest at about 4 light years', () => {
    const distance = distanceOfParallax(STARS[0].parallax);
    expect(distance / LIGHT_YEAR).toBeGreaterThan(4.2);
    expect(distance / LIGHT_YEAR).toBeLessThan(4.3);
  });

  it('lie where their latitudes say', () => {
    for (const star of STARS) {
      expect(star.latitude).toBeCloseTo(eclipticLatitude(star.ra, star.dec), 15);
      expect(star.source).toMatch(/^https:\/\//);
    }
    // Proxima is a southern star, Vega a northern one.
    expect(STARS[0].latitude).toBeLessThan(0);
    expect(STARS[2].latitude).toBeGreaterThan(0);
  });
});

describe('the limits of the instruments (SIM-013.14)', () => {
  // Published typical precisions, opened 2026-12-05 (docs/models/stellar-parallax.md quotes the
  // sentences): arXiv:1706.00709 mean 1.14 mas; Perryman et al. 1997 median 0.97 mas;
  // arXiv:1801.01120 mean 45 microarcsec; arXiv:2012.03380 median 0.02-0.03 mas.
  // The rule: the distance at which the uncertainty is a tenth of the parallax.
  const expected = [
    ['ground', 1.14, 87.7193],
    ['hipparcos', 0.97, 103.0928],
    ['hubble', 0.045, 2222.222],
    ['gaia', 0.03, 3333.333],
  ];

  it('are the four instruments in the order of the requirement', () => {
    expect(INSTRUMENTS.map((i) => i.id)).toEqual(expected.map(([id]) => id));
    for (const instrument of INSTRUMENTS) expect(instrument.source).toMatch(/^https:\/\//);
  });

  it('follow from the precision by one rule', () => {
    expect(LIMIT_FACTOR).toBe(10);
    for (const [index, [, sigma, parsecs]] of expected.entries()) {
      const instrument = INSTRUMENTS[index];
      expect(instrument.sigma / MAS).toBeCloseTo(sigma, 12);
      const limit = instrumentLimit(instrument.sigma);
      near(limit.parallax, 10 * sigma * MAS, 1e-12);
      near(limit.distance / PARSEC, parsecs, 1e-6);
    }
  });

  it('decide whether a parallax can be measured, the limit itself included', () => {
    const sigma = INSTRUMENTS[0].sigma;
    expect(isMeasurable(10 * sigma, sigma)).toBe(true);
    expect(isMeasurable(9.999 * sigma, sigma)).toBe(false);
    expect(() => instrumentLimit(0)).toThrow(RangeError);
  });

  // The contract: at least one preset that a ground telescope cannot measure but a satellite can.
  it('leave a preset that only some can measure', () => {
    const delCep = STARS.find((s) => s.id === 'delCep');
    expect(INSTRUMENTS.map((i) => isMeasurable(delCep.parallax, i.sigma))).toEqual([
      false,
      false,
      true,
      true,
    ]);
  });
});

describe('the comparison of the true scale (SIM-013.8)', () => {
  // Calculation: 1.30197 pc = 268 549 au; at 1 cm for 1 au that is 2 685 m.
  it('puts the nearest star 2.7 km away when the orbit has a radius of 1 cm', () => {
    near(orbitAsDrawn(distanceOfParallax(STARS[0].parallax), 0.01), 2685.5, 1e-4);
    expect(() => orbitAsDrawn(PARSEC, 0)).toThrow(RangeError);
  });
});
