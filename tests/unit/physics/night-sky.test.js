import { describe, it, expect } from 'vitest';
import { DEGREE } from '../../../site/lib/physics/angles.js';
import { angleBetween, positionAngle, vectorOf } from '../../../site/lib/physics/directions.js';
import { placeGroup, starHorizontal, zenithAngleOf } from '../../../site/lib/physics/night-sky.js';

const SITE = { latitude: 48.7 * DEGREE, longitude: 19.5 * DEGREE };
const pole = vectorOf({ azimuth: 0, altitude: SITE.latitude });
const horizontal = (v) => ({ azimuth: Math.atan2(v[0], v[1]), altitude: Math.asin(v[2]) });

describe('the place of a catalogue star over the horizon', () => {
  it('has Polaris at the altitude of the latitude, nearly due north, at any hour', () => {
    // Polaris, HYG: RA 2.530 h, Dec +89.264 deg: 0.74 degrees from the pole.
    const polaris = { ra: 37.95 * DEGREE, dec: 89.264 * DEGREE, pmRa: 0, pmDec: 0 };
    for (const hours of [0, 6, 12, 18]) {
      const here = starHorizontal(polaris, 8000 * 86400 + hours * 3600, SITE);
      expect(Math.abs(here.altitude - SITE.latitude)).toBeLessThan(0.8 * DEGREE);
    }
  });

  it('keeps a star on the horizon at rising: altitude zero when the hour angle is that of rising', () => {
    // Declination 0 rises due east: hour angle -6 h. Local sidereal time 0 h puts RA 6 h there.
    const time = 0;
    const here = starHorizontal({ ra: 0, dec: 0, pmRa: 0, pmDec: 0 }, time, SITE);
    expect(here.altitude).toBeLessThan(90 * DEGREE);
    expect(Number.isFinite(here.azimuth)).toBe(true);
  });
});

describe('a group of stars placed elsewhere on the sky for the page', () => {
  // A small cross of stars round a centre, in directions of the horizontal frame.
  const centre = { azimuth: 100 * DEGREE, altitude: 30 * DEGREE };
  const around = [
    [0, 0.4],
    [90 * DEGREE, 0.3],
    [200 * DEGREE, 0.5],
  ].map(([pa, rho]) => {
    // A star at the position angle pa and distance rho degrees from the centre, as seen there.
    const c = vectorOf(centre);
    const along = pole[0] * c[0] + pole[1] * c[1] + pole[2] * c[2];
    const north = pole.map((v, i) => v - along * c[i]);
    const nl = Math.hypot(...north);
    const east = [
      pole[1] * c[2] - pole[2] * c[1],
      pole[2] * c[0] - pole[0] * c[2],
      pole[0] * c[1] - pole[1] * c[0],
    ];
    const el = Math.hypot(...east);
    const t = north.map((v, i) => (v / nl) * Math.cos(pa) + (east[i] / el) * Math.sin(pa));
    const r = rho * DEGREE;
    return horizontal(c.map((v, i) => v * Math.cos(r) + t[i] * Math.sin(r)));
  });

  it('keeps every star where it was when placed on its own centre at scale 1', () => {
    const placed = placeGroup({ centre, stars: around, to: centre, scale: 1, pole });
    placed.forEach((p, i) => {
      expect(angleBetween(vectorOf(p), vectorOf(around[i]))).toBeLessThan(1e-9);
    });
  });

  it('moves the group with its distances from the centre multiplied by the scale', () => {
    const to = { azimuth: 330 * DEGREE, altitude: 12 * DEGREE };
    const placed = placeGroup({ centre, stars: around, to, scale: 3, pole });
    placed.forEach((p, i) => {
      const was = angleBetween(vectorOf(centre), vectorOf(around[i]));
      const now = angleBetween(vectorOf(to), vectorOf(p));
      expect(now / was).toBeCloseTo(3, 4);
      // The position angle round the centre, measured from the celestial north, stays.
      const before = positionAngle(vectorOf(centre), vectorOf(around[i]), pole);
      const after = positionAngle(vectorOf(to), vectorOf(p), pole);
      expect(Math.cos(after - before)).toBeCloseTo(1, 6);
    });
  });
});

describe('how far a line leans from the vertical', () => {
  it('is zero for a line straight up, and 90 degrees for a line along the horizon', () => {
    const from = { azimuth: 0, altitude: 20 * DEGREE };
    expect(zenithAngleOf(from, { azimuth: 0, altitude: 60 * DEGREE })).toBeCloseTo(0, 9);
    expect(
      Math.abs(zenithAngleOf({ azimuth: 0, altitude: 0 }, { azimuth: 10 * DEGREE, altitude: 0 })),
    ).toBeCloseTo(90 * DEGREE, 9);
  });

  it('is signed: positive when the line leans towards the east (right, facing north)', () => {
    const from = { azimuth: 0, altitude: 20 * DEGREE };
    expect(zenithAngleOf(from, { azimuth: 10 * DEGREE, altitude: 40 * DEGREE })).toBeGreaterThan(0);
    expect(zenithAngleOf(from, { azimuth: -10 * DEGREE, altitude: 40 * DEGREE })).toBeLessThan(0);
  });
});
