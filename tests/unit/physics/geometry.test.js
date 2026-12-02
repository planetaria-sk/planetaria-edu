import { describe, it, expect } from 'vitest';
import {
  distanceAt,
  elongationAt,
  isPathBlocked,
  isDisrupted,
} from '../../../site/lib/physics/geometry.js';
import { AU, at } from '../_helpers/orbit.js';

const RAD = Math.PI / 180;
const R = 695700000; // IAU 2015 B3 nominal solar radius, m

// JPL Horizons API (https://ssd.jpl.nasa.gov/api/horizons.api), queried 2026-12-02, DE441 and
// mar099: COMMAND='499' CENTER='500@399' EPHEM_TYPE=VECTORS VEC_TABLE=3 VEC_CORR='NONE'
// REF_PLANE=ECLIPTIC REF_SYSTEM=ICRF OUT_UNITS='KM-S' TIME_TYPE=TDB, at 00:00 TDB. Range in km.
const RANGES = [
  [2000, 1, 1, 'window start', 276291230.867265],
  [2003, 8, 27, 'close approach', 55759814.35803045],
  [2010, 5, 1, 'quadrature', 192469180.2771046],
  [2019, 9, 2, 'conjunction', 400134565.1197782],
  [2027, 2, 20, 'opposition', 101415246.0998491],
  [2031, 8, 15, 'quadrature', 147013797.6279208],
  [2045, 5, 2, 'conjunction, blocked', 368218486.0622516],
  [2049, 12, 31, 'window end', 302262989.3090447],
];

// Tolerance 100 000 km. Budget: JPL's nominal errors for the mean elements give about
// 67 600 km, and the Earth-Moon barycentre used for Earth is up to 4 942 km from the geocentre.
// NOTE: the figure was fixed AFTER the prototype errors were seen: over 3 653 Horizons samples
// (every 5 days, 2000 to 2050) the worst error was 75 222 km (owner approval, STOP 1).
const RANGE_TOLERANCE_KM = 100000;

describe('Earth-Mars distance against JPL Horizons', () => {
  for (const [y, m, d, label, km] of RANGES) {
    it(`${y}-${m}-${d} (${label})`, () => {
      expect(Math.abs(distanceAt(at(y, m, d)) / 1000 - km)).toBeLessThan(RANGE_TOLERANCE_KM);
    });
  }
});

// Horizons OBSERVER table, QUANTITIES='23' (S-O-T), CENTER='500@399', 00:00, queried
// 2026-12-02. Tolerance 0.03 deg: element errors, and Horizons gives the apparent angle.
const ANGLES = [
  [2010, 5, 1, 91.9765],
  [2019, 9, 2, 1.0939],
  [2023, 11, 18, 0.1338],
  [2045, 5, 2, 0.1803],
];

describe('Sun-Earth-Mars angle against JPL Horizons', () => {
  for (const [y, m, d, degrees] of ANGLES) {
    it(`${y}-${m}-${d}`, () => {
      expect(Math.abs(elongationAt(at(y, m, d)) / RAD - degrees)).toBeLessThan(0.03);
    });
  }
});

// Hand-worked cases: a straight segment parallel to the x axis at height h passes the Sun's
// centre at distance h.
describe('blocking by the solar disc', () => {
  const path = (h, z = 0) => [
    [-AU, h, z],
    [AU, h, z],
  ];

  it('is blocked at 0.99 solar radii and through the centre', () => {
    expect(isPathBlocked(...path(0.99 * R))).toBe(true);
    expect(isPathBlocked(...path(0))).toBe(true);
  });

  it('is clear at 1.01 solar radii, and at exactly one radius ("under one radius")', () => {
    expect(isPathBlocked(...path(1.01 * R))).toBe(false);
    expect(isPathBlocked(...path(R))).toBe(false);
  });

  it('is clear when the Sun lies behind the sender, on the line but not on the segment', () => {
    expect(isPathBlocked([AU, 0, 0], [2 * AU, 0, 0])).toBe(false);
    expect(isPathBlocked([2 * AU, 0, 0], [AU, 0, 0])).toBe(false);
  });

  it('is clear when the path crosses the Sun only in the top view and passes above it', () => {
    expect(isPathBlocked(...path(0, 2 * R))).toBe(false);
  });
});

describe('disruption near conjunction', () => {
  it('below 2 deg is disrupted; 2 deg and above is not', () => {
    expect(isDisrupted(0)).toBe(true);
    expect(isDisrupted(1.999 * RAD)).toBe(true);
    expect(isDisrupted(2 * RAD)).toBe(false);
    expect(isDisrupted(90 * RAD)).toBe(false);
  });
});
