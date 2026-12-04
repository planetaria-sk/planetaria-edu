import { describe, it, expect } from 'vitest';
import { elementsAt } from '../../../site/lib/physics/planets.js';
import { directionFrom, wrapAngle } from '../../../site/lib/physics/geocentric.js';
import { AU, DAY, at } from '../_helpers/orbit.js';

const RAD = Math.PI / 180;

// JPL, "Approximate Positions of the Planets", Table 1, valid 1800 AD to 2050 AD,
// https://ssd.jpl.nasa.gov/planets/approx_pos.html (opened 2026-12-04).
// [value at J2000, rate per Julian century]
const NAMES = [
  'semiMajorAxis',
  'eccentricity',
  'inclination',
  'meanLongitude',
  'perihelionLongitude',
  'node',
];
const TABLE = {
  mercury: [
    [0.38709927, 0.00000037],
    [0.20563593, 0.00001906],
    [7.00497902, -0.00594749],
    [252.2503235, 149472.67411175],
    [77.45779628, 0.16047689],
    [48.33076593, -0.12534081],
  ],
  venus: [
    [0.72333566, 0.0000039],
    [0.00677672, -0.00004107],
    [3.39467605, -0.0007889],
    [181.9790995, 58517.81538729],
    [131.60246718, 0.00268329],
    [76.67984255, -0.27769418],
  ],
  jupiter: [
    [5.202887, -0.00011607],
    [0.04838624, -0.00013253],
    [1.30439695, -0.00183714],
    [34.39644051, 3034.74612775],
    [14.72847983, 0.21252668],
    [100.47390909, 0.20469106],
  ],
  saturn: [
    [9.53667594, -0.0012506],
    [0.05386179, -0.00050991],
    [2.48599187, 0.00193609],
    [49.95424423, 1222.49362201],
    [92.59887831, -0.41897216],
    [113.66242448, -0.28867794],
  ],
};

describe('further planets: the rows of the JPL table', () => {
  it.each(Object.entries(TABLE))('%s: at J2000 and one century earlier', (planet, row) => {
    for (const T of [0, -1]) {
      const got = elementsAt(/** @type {any} */ (planet), T * 36525 * DAY);
      NAMES.forEach((name, i) => {
        const value = row[i][0] + row[i][1] * T;
        if (name === 'semiMajorAxis') expect(got[name] / AU).toBeCloseTo(value, 11);
        else if (name === 'eccentricity') expect(got[name]).toBeCloseTo(value, 11);
        else expect(got[name], name).toBeCloseTo(value * RAD, 7);
      });
    }
  });
});

// JPL Horizons API (DE441), opened 2026-12-04: geometric vectors from the geocentre (500@399),
// ecliptic of J2000, 00:00 TDB. Targets 199, 299, 599 (jup365_merged) and 699 (sat441l).
// Ecliptic longitude and latitude, deg.
const DATES = [
  [1850, 3, 1],
  [2003, 2, 27],
  [2027, 3, 3],
  [2047, 2, 26],
];
const SEEN = {
  mercury: {
    tolerance: [0.03, 0.01],
    values: [
      [315.3763, 0.299],
      [320.1094, -1.9218],
      [320.5551, 1.9334],
      [315.8613, 2.195],
    ],
  },
  venus: {
    tolerance: [0.05, 0.01],
    values: [
      [341.6811, -1.4318],
      [295.8212, 1.1084],
      [301.6756, 0.6447],
      [8.1632, -0.6982],
    ],
  },
  jupiter: {
    tolerance: [0.25, 0.02],
    values: [
      [171.2867, 1.4928],
      [130.0172, 0.8881],
      [139.1328, 1.0699],
      [18.6209, -1.1008],
    ],
  },
  saturn: {
    tolerance: [0.35, 0.02],
    values: [
      [9.161, -2.2232],
      [82.1162, -1.1029],
      [12.9256, -2.2649],
      [272.2308, 1.0651],
    ],
  },
};

describe('further planets: directions seen from the Earth against JPL Horizons', () => {
  // Tolerances follow the nominal errors of Table 1 and the measured differences.
  it.each(Object.entries(SEEN))('%s on four dates', (planet, { tolerance, values }) => {
    DATES.forEach(([y, m, d], i) => {
      const got = directionFrom('earth', /** @type {any} */ (planet), at(y, m, d));
      const [longitude, latitude] = values[i];
      expect(Math.abs(wrapAngle(got.longitude - longitude * RAD)) / RAD).toBeLessThan(tolerance[0]);
      expect(Math.abs(got.latitude / RAD - latitude)).toBeLessThan(tolerance[1]);
    });
  });
});
