import { describe, it, expect } from 'vitest';
import {
  ARCMINUTE,
  ARCSECOND,
  DEGREE,
  MILLIARCSECOND,
  angleOfObject,
  distanceForAngle,
  groupsByEye,
  horizontalPosition,
  illuminatedFraction,
  inUnits,
  midpoint,
  pathAboveHorizon,
  phaseAngles,
  project,
  separation,
  sizeAtAngle,
  smallAngle,
} from '../../../site/lib/physics/angles.js';

const rad = (degrees) => degrees * DEGREE;
const deg = (radians) => radians / DEGREE;
const at = (ra, dec) => ({ ra: rad(ra), dec: rad(dec) });

describe('units of angle (SIM-014.3)', () => {
  // Exact by definition of the units.
  it('one degree is 60 arcminutes, 3600 arcseconds and 3 600 000 milliarcseconds', () => {
    const units = inUnits(DEGREE);
    expect(units.deg).toBeCloseTo(1, 12);
    expect(units.arcmin).toBeCloseTo(60, 10);
    expect(units.arcsec).toBeCloseTo(3600, 8);
    expect(units.mas).toBeCloseTo(3600000, 5);
    expect(ARCMINUTE * 60).toBeCloseTo(DEGREE, 15);
    expect(ARCSECOND * 60).toBeCloseTo(ARCMINUTE, 18);
    expect(MILLIARCSECOND * 1000).toBeCloseTo(ARCSECOND, 20);
  });

  // 648 000 / pi arcseconds; the digits as printed for the astronomical unit and the parsec.
  it('one radian is about 206 265 arcseconds', () => {
    expect(inUnits(1).arcsec).toBeCloseTo(206264.806, 3);
  });
});

describe('the angle of an object (SIM-014.2)', () => {
  // 2 atan(1/2) = 53.130102354... degrees (the complement of the angle of a 3-4-5 triangle
  // doubled: atan(3/4) = 36.87, 90 - 36.87 = 53.13).
  it('an object as wide as it is far spans 53.13 degrees', () => {
    expect(deg(angleOfObject(1, 1))).toBeCloseTo(53.130102, 5);
    expect(deg(angleOfObject(7000, 7000))).toBeCloseTo(53.130102, 5);
    expect(deg(angleOfObject(2, 1))).toBeCloseTo(90, 10);
  });

  // The series of the arctangent: size/distance exceeds the angle by a share of x^2/12, which at
  // 10 degrees is 0.25 %; below 10 degrees the two agree within 0.3 %, below 1 degree within
  // 0.003 %.
  it('the small-angle form agrees below 10 degrees and fails at large angles', () => {
    const excess = (angle) => {
      const size = sizeAtAngle(rad(angle), 5);
      return smallAngle(size, 5) / angleOfObject(size, 5) - 1;
    };
    expect(excess(10)).toBeGreaterThan(0);
    expect(excess(10)).toBeLessThan(0.003);
    expect(excess(1)).toBeLessThan(0.00003);
    expect(excess(53.130102)).toBeGreaterThan(0.07);
  });

  it('twice the distance halves a small angle and not quite a large one', () => {
    expect(angleOfObject(1, 2000) / angleOfObject(1, 1000)).toBeCloseTo(0.5, 6);
    expect(deg(angleOfObject(2, 2))).toBeCloseTo(53.130102, 5);
  });

  it('size and distance follow back from the angle', () => {
    expect(sizeAtAngle(angleOfObject(3, 11), 11)).toBeCloseTo(3, 12);
    expect(distanceForAngle(3, angleOfObject(3, 11))).toBeCloseTo(11, 12);
  });

  // A coin of 23.25 mm at 206 264.806 times its diameter: 0.02325 x 206 264.806 = 4795.657 m,
  // multiplied by hand; for one milliarcsecond a thousand times as far.
  it('the 1 euro coin spans an arcsecond from 4795.7 m', () => {
    expect(distanceForAngle(0.02325, ARCSECOND)).toBeCloseTo(4795.657, 2);
    expect(distanceForAngle(0.02325, MILLIARCSECOND)).toBeCloseTo(4795656.7, 0);
  });

  it.each([
    [-1, 1],
    [1, 0],
    [1, -2],
    [NaN, 1],
  ])('refuses a size of %s at a distance of %s', (size, distance) => {
    expect(() => angleOfObject(size, distance)).toThrow(RangeError);
  });
});

describe('positions on the sky', () => {
  it('separation: along the equator, across the pole, and for a tiny angle', () => {
    expect(deg(separation(at(10, 0), at(100, 0)))).toBeCloseTo(90, 10);
    expect(deg(separation(at(0, 80), at(180, 80)))).toBeCloseTo(20, 10);
    expect(separation(at(50, 60), at(50, 60 + 1 / 3600000)) / MILLIARCSECOND).toBeCloseTo(1, 4);
    // At declination 60 a degree of right ascension is half a degree of arc.
    expect(deg(separation(at(0, 60), at(1, 60)))).toBeCloseTo(0.5, 4);
  });

  it('the midpoint is as far from both', () => {
    const a = at(165.9, 61.8);
    const b = at(206.9, 49.3);
    const middle = midpoint(a, b);
    expect(separation(a, middle)).toBeCloseTo(separation(a, b) / 2, 12);
    expect(separation(b, middle)).toBeCloseTo(separation(a, b) / 2, 12);
  });

  // The azimuthal equidistant chart: distances from its centre are true, north is up (+y), east
  // is +x.
  it('projects with true distances from the centre', () => {
    const centre = at(180, 55);
    for (const point of [at(190, 62), at(165, 49), at(180, 55.001)]) {
      const { x, y } = project(centre, point);
      expect(Math.hypot(x, y)).toBeCloseTo(separation(centre, point), 12);
    }
    expect(project(centre, centre)).toEqual({ x: 0, y: 0 });
    expect(project(centre, at(180, 56)).y).toBeGreaterThan(0);
    expect(project(centre, at(181, 55)).x).toBeGreaterThan(0);
  });
});

describe('the daily path of the Sun (SIM-014.5, step 2)', () => {
  // Geometry: on the celestial equator half of every daily circle is above a level horizon.
  it.each([0, 15, 48.7, 66, 89])('is half a circle at an equinox at latitude %s', (latitude) => {
    expect(deg(pathAboveHorizon(rad(latitude), 0))).toBeCloseTo(180, 9);
  });

  // cos H = -tan(48.7) tan(23.44) = -0.49356, H = 119.576 degrees; the path is 2H.
  it('is longer at the June solstice and shorter in December at 48.7 degrees north', () => {
    expect(deg(pathAboveHorizon(rad(48.7), rad(23.44)))).toBeCloseTo(239.15, 1);
    expect(deg(pathAboveHorizon(rad(48.7), rad(-23.44)))).toBeCloseTo(120.85, 1);
  });

  // U.S. Naval Observatory, one-day table for 48.7 N, 19.5 E, UT+1, opened 2026-12-05
  // (aa.usno.navy.mil/api/rstt/oneday): 2027-06-21 rise 03:39, set 19:48, so 16 h 9 min;
  // 2027-12-22 rise 07:32, set 15:49, so 8 h 17 min. Its rising is of the upper limb with
  // refraction, a centre 50 arcminutes below the horizon. Tolerance 2 minutes: both times are
  // printed to the minute and the declination is held fixed over the day.
  it.each([
    ['June', 23.44, 16 * 60 + 9],
    ['December', -23.44, 8 * 60 + 17],
  ])('agrees with the published day length in %s', (_name, declination, minutes) => {
    const path = pathAboveHorizon(rad(48.7), rad(declination), rad(-50 / 60));
    const hours = deg(path) / 15;
    expect(Math.abs(hours * 60 - minutes)).toBeLessThan(2);
  });

  it('is the whole circle or nothing inside the polar circles', () => {
    expect(deg(pathAboveHorizon(rad(80), rad(23.44)))).toBe(360);
    expect(pathAboveHorizon(rad(80), rad(-23.44))).toBe(0);
    expect(deg(pathAboveHorizon(rad(90), rad(23.44)))).toBe(360);
    expect(pathAboveHorizon(rad(90), rad(-23.44))).toBe(0);
    // At the pole the equinox Sun runs along the horizon: counted as half, as everywhere.
    expect(deg(pathAboveHorizon(rad(90), 0))).toBe(180);
  });

  it('the equinox Sun rises due east, culminates due south and sets due west', () => {
    const latitude = rad(48.7);
    const rise = horizontalPosition(latitude, 0, rad(-90));
    const noon = horizontalPosition(latitude, 0, 0);
    const set = horizontalPosition(latitude, 0, rad(90));
    expect(deg(rise.altitude)).toBeCloseTo(0, 9);
    expect(deg(rise.azimuth)).toBeCloseTo(90, 9);
    expect(deg(noon.altitude)).toBeCloseTo(90 - 48.7, 9);
    expect(deg(noon.azimuth)).toBeCloseTo(180, 9);
    expect(deg(set.azimuth)).toBeCloseTo(270, 9);
  });
});

describe('the phases of the Moon (SIM-014.5, step 3)', () => {
  // By definition of the phases.
  it('are eight, each 45 degrees further from the Sun, to 180 at full Moon and back', () => {
    const phases = phaseAngles();
    expect(phases.map((p) => Math.round(deg(p.elongation)))).toEqual([
      0, 45, 90, 135, 180, 225, 270, 315,
    ]);
    expect(phases.map((p) => Math.round(deg(p.fromSun)))).toEqual([
      0, 45, 90, 135, 180, 135, 90, 45,
    ]);
  });

  it('are lit from nothing through half to whole', () => {
    expect(illuminatedFraction(0)).toBe(0);
    expect(illuminatedFraction(rad(90))).toBeCloseTo(0.5, 12);
    expect(illuminatedFraction(rad(180))).toBe(1);
  });
});

describe('what the unaided eye keeps apart', () => {
  const points = [
    { x: 0, y: 0 },
    { x: 0.5, y: 0 },
    { x: 1.2, y: 0 },
    { x: 5, y: 0 },
  ];

  it('joins what is closer than the limit, also through a neighbour', () => {
    expect(groupsByEye(points, 1)).toEqual([
      { x: (0 + 0.5 + 1.2) / 3, y: 0, count: 3 },
      { x: 5, y: 0, count: 1 },
    ]);
    expect(groupsByEye(points, 0.1)).toHaveLength(4);
    expect(groupsByEye([], 1)).toEqual([]);
  });
});
