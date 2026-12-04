import { describe, it, expect } from 'vitest';
import {
  APPARITION_REACH,
  apparition,
  oppositionsBetween,
  unwrappedLongitude,
} from '../../../site/lib/physics/retrograde.js';
import {
  geocentricDirection,
  sunDirection,
  wrapAngle,
} from '../../../site/lib/physics/geocentric.js';
import { DAY, at } from '../_helpers/orbit.js';

const RAD = Math.PI / 180;
const minute = ([y, m, d, h, min]) => at(y, m, d) + h * 3600 + min * 60;

// The validity of the elements, with the reach of an apparition kept inside it.
const FROM = at(1800, 1, 1);
const TO = at(2051, 1, 1);
let all;
const list = () => (all ??= oppositionsBetween(FROM + APPARITION_REACH, TO - APPARITION_REACH));
/** The computed opposition of a calendar year (there is at most one). */
const inYear = (year) => list().find((t) => t >= at(year, 1, 1) && t < at(year + 1, 1, 1));

// Reference: JPL Horizons API (DE441, mar099), opened 2026-12-04, geometric vectors of Mars
// (499) and the Sun (10) from the geocentre (500@399), ecliptic of J2000, TDB, 1 day steps;
// the instants found by 6-point interpolation of the longitudes.
const OPPOSITIONS = [
  [2003, 8, 28, 17, 52],
  [2018, 7, 27, 5, 6],
  [2022, 12, 8, 5, 35],
  [2027, 2, 19, 15, 44],
  [2029, 3, 25, 7, 42],
  [2035, 9, 15, 19, 32],
];

// IMCCE, https://promenade.imcce.fr/en/pages6/887.html, opened 2026-12-04. The page does not
// state its time scale.
const PUBLISHED = [
  [2018, 7, 27, 5, 12],
  [2022, 12, 8, 5, 41],
  [2027, 2, 19, 15, 50],
  [2029, 3, 25, 7, 48],
];

// Stationary points in ecliptic longitude, from the same Horizons vectors: first, second,
// length (days), arc (deg).
const STATIONS = [
  [2018, [2018, 6, 26, 20, 54], [2018, 8, 27, 14, 3], 61.715, 10.611],
  [2020, [2020, 9, 9, 22, 15], [2020, 11, 14, 0, 35], 65.097, 12.91],
  [2027, [2027, 1, 10, 12, 48], [2027, 4, 1, 14, 5], 81.054, 19.505],
  [2033, [2033, 5, 26, 23, 38], [2033, 8, 1, 14, 23], 66.615, 12.716],
];

describe('oppositions of Mars', () => {
  // Tolerance 0.1 d: the measured model error against Horizons stays below 0.03 d.
  it.each(OPPOSITIONS)('%i-%i-%i agrees with Horizons', (...parts) => {
    const got = inYear(parts[0]);
    expect(Math.abs(got - minute(parts)) / DAY).toBeLessThan(0.1);
  });

  it.each(PUBLISHED)('%i-%i-%i agrees with the IMCCE table', (...parts) => {
    const got = inYear(parts[0]);
    expect(Math.abs(got - minute(parts)) / DAY).toBeLessThan(0.1);
  });

  it('is the instant at which Mars and the Sun are half a turn apart in longitude', () => {
    expect(list().length).toBeGreaterThan(100);
    for (const t of list()) {
      const apart = wrapAngle(
        geocentricDirection('mars', t).longitude - sunDirection(t).longitude - Math.PI,
      );
      expect(Math.abs(apart)).toBeLessThan(1e-6);
    }
  });

  it('are computed for the whole validity: 118 of them, in order, from 1800 to 2050', () => {
    const found = list();
    expect(found).toHaveLength(118);
    expect(found[0]).toBeGreaterThan(at(1800, 11, 8));
    expect(found[0]).toBeLessThan(at(1800, 11, 11));
    expect(found.at(-1)).toBeGreaterThan(at(2050, 8, 13));
    expect(found.at(-1)).toBeLessThan(at(2050, 8, 16));
    // The interval between two oppositions is a little over two years.
    for (let i = 1; i < found.length; i++) {
      const days = (found[i] - found[i - 1]) / DAY;
      expect(days).toBeGreaterThan(760);
      expect(days).toBeLessThan(815);
    }
  });
});

describe('stationary points and the backward motion', () => {
  // Tolerances 0.2 d for instants and length, 0.02 deg for the arc: the measured model errors
  // against Horizons stay below 0.09 d and 0.009 deg.
  it.each(STATIONS)('%i: both stationary points, length and arc', (year, first, second, d, arc) => {
    const got = apparition(inYear(year));
    expect(Math.abs(got.firstStation - minute(first)) / DAY).toBeLessThan(0.2);
    expect(Math.abs(got.secondStation - minute(second)) / DAY).toBeLessThan(0.2);
    expect(Math.abs(got.duration / DAY - d)).toBeLessThan(0.2);
    expect(Math.abs(got.arc / RAD - arc)).toBeLessThan(0.02);
  });

  it('differ from one opposition to the next', () => {
    const found = STATIONS.map(([year]) => apparition(inYear(year)));
    expect(new Set(found.map((a) => Math.round(a.duration / DAY))).size).toBe(4);
    expect(new Set(found.map((a) => (a.arc / RAD).toFixed(1))).size).toBe(4);
  });

  it('enclose the opposition, with Mars moving backwards between and forwards outside', () => {
    expect(list().length).toBeGreaterThan(100);
    for (const t of list()) {
      const a = apparition(t);
      expect(a.opposition).toBe(t);
      expect(a.longitude).toBeCloseTo(geocentricDirection('mars', t).longitude, 12);
      expect(a.firstStation).toBeLessThan(t);
      expect(a.secondStation).toBeGreaterThan(t);
      expect(a.duration).toBe(a.secondStation - a.firstStation);
      expect(a.duration / DAY).toBeGreaterThan(55);
      expect(a.duration / DAY).toBeLessThan(85);
      expect(a.arc / RAD).toBeGreaterThan(9);
      expect(a.arc / RAD).toBeLessThan(21);
      const rate = (u) =>
        wrapAngle(
          geocentricDirection('mars', u + 600).longitude -
            geocentricDirection('mars', u - 600).longitude,
        );
      expect(rate(t)).toBeLessThan(0);
      expect(rate(a.firstStation - DAY)).toBeGreaterThan(0);
      expect(rate(a.firstStation + DAY)).toBeLessThan(0);
      expect(rate(a.secondStation - DAY)).toBeLessThan(0);
      expect(rate(a.secondStation + DAY)).toBeGreaterThan(0);
    }
  });

  it('are found also where the path crosses longitude 0', () => {
    const crossing = list()
      .map((t) => apparition(t))
      .filter((a) => {
        const first = geocentricDirection('mars', a.firstStation).longitude;
        const second = geocentricDirection('mars', a.secondStation).longitude;
        return first < Math.PI / 2 && second > (3 * Math.PI) / 2;
      });
    expect(crossing.length).toBeGreaterThan(0);
    for (const a of crossing) {
      const first = unwrappedLongitude(a.firstStation, a.longitude);
      const second = unwrappedLongitude(a.secondStation, a.longitude);
      expect(first - second).toBeCloseTo(a.arc, 9);
      expect(Math.abs(first - a.longitude)).toBeLessThan(Math.PI / 4);
    }
  });
});
