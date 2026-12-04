import { describe, it, expect } from 'vitest';
import {
  ASTRONOMICAL_UNIT,
  MEAN_ORBIT_RADIUS,
  SIDEREAL_PERIOD,
  VENUS_MEAN_ORBIT_RADIUS,
} from '../../../site/lib/physics/constants.js';
import {
  EARTH_ORBIT,
  MARS_ORBIT,
  MARS_PAIR,
  VENUS_ORBIT,
  circularPosition,
  directionOf,
  geocentricOuter,
  heliocentric,
  separationAt,
} from '../../../site/lib/physics/circular-models.js';
import { DAY, norm, sub } from '../_helpers/orbit.js';

// NASA planetary fact sheets, opened 2026-12-04: semi-major axis and sidereal orbit period,
// https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html, venusfact.html, marsfact.html
const A = { earth: 149.598e9, mars: 227.956e9, venus: 108.21e9 };
const P = { earth: 365.256 * DAY, mars: 686.98 * DAY, venus: 224.701 * DAY };

const TURN = 2 * Math.PI;
const wrap = (a) => a - TURN * Math.round(a / TURN);
const angle = (v) => Math.atan2(v[1], v[0]);
/** Instants over more than a synodic period either side of opposition, not on whole days. */
const TIMES = Array.from({ length: 1000 }, (_, i) => (i - 500) * 1.7 * DAY);

describe('circular models: the shared data', () => {
  it('takes the radius of Venus and the three periods from the fact sheets', () => {
    expect(VENUS_MEAN_ORBIT_RADIUS).toBe(A.venus);
    expect(SIDEREAL_PERIOD).toEqual(P);
    // The existing constant of the idealised transfer stays as it was.
    expect(MEAN_ORBIT_RADIUS).toEqual({ earth: A.earth, mars: A.mars });
    expect(ASTRONOMICAL_UNIT).toBeGreaterThan(0);
  });

  it('builds the three orbits and the pair of the first scene from them', () => {
    expect(EARTH_ORBIT).toEqual({ radius: A.earth, period: P.earth });
    expect(MARS_ORBIT).toEqual({ radius: A.mars, period: P.mars });
    expect(VENUS_ORBIT).toEqual({ radius: A.venus, period: P.venus });
    expect(MARS_PAIR).toEqual({ earth: EARTH_ORBIT, planet: MARS_ORBIT });
  });
});

describe('circular models: uniform motion on a circle', () => {
  const orbit = { radius: 10, period: 100 };

  it('goes counterclockwise once in a period, from its phase', () => {
    expect(circularPosition(orbit, 0)).toEqual([10, 0]);
    const quarter = circularPosition(orbit, 25);
    expect(quarter?.[0]).toBeCloseTo(0, 9);
    expect(quarter?.[1]).toBeCloseTo(10, 9);
    const shifted = circularPosition(orbit, 0, Math.PI);
    expect(shifted?.[0]).toBeCloseTo(-10, 9);
  });

  it('refuses an orbit or a time that is not usable', () => {
    for (const bad of [
      { radius: 0, period: 1 },
      { radius: 1, period: 0 },
      { radius: -1, period: 1 },
      { radius: 1, period: Number.NaN },
    ]) {
      expect(() => circularPosition(bad, 0)).toThrow(RangeError);
    }
    expect(() => circularPosition(orbit, Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => circularPosition(orbit, 0, Number.NaN)).toThrow(RangeError);
  });
});

describe('circular models: Mars, the Sun in the middle', () => {
  it('has both planets on their circles, in line at the opposition', () => {
    for (const t of TIMES) {
      const h = heliocentric(MARS_PAIR, t);
      expect(norm(h.earth)).toBeCloseTo(A.earth, -2);
      expect(norm(h.planet)).toBeCloseTo(A.mars, -2);
      expect(wrap(angle(h.earth) - (TURN * t) / P.earth)).toBeCloseTo(0, 9);
      expect(wrap(angle(h.planet) - (TURN * t) / P.mars)).toBeCloseTo(0, 9);
    }
    const h = heliocentric(MARS_PAIR, 0);
    expect(h.earth).toEqual([A.earth, 0]);
    expect(h.planet).toEqual([A.mars, 0]);
  });
});

describe('circular models: Mars, the Earth in the middle (SIM-009.3)', () => {
  it('turns the deferent with the period of Mars and the epicycle with that of the Earth', () => {
    for (const t of TIMES) {
      const g = geocentricOuter(MARS_PAIR, t);
      const spoke = sub(g.planet, g.centre);
      expect(norm(g.centre)).toBeCloseTo(A.mars, -2);
      expect(norm(spoke) / norm(g.centre)).toBeCloseTo(A.earth / A.mars, 12);
      expect(wrap(angle(g.centre) - (TURN * t) / P.mars)).toBeCloseTo(0, 9);
      expect(wrap(angle(spoke) - (TURN * t) / P.earth - Math.PI)).toBeCloseTo(0, 9);
    }
  });

  it('carries the Sun round the Earth, the radius of the epicycle parallel to its line', () => {
    for (const t of TIMES) {
      const g = geocentricOuter(MARS_PAIR, t);
      expect(norm(g.sun)).toBeCloseTo(A.earth, -2);
      expect(wrap(angle(sub(g.planet, g.centre)) - angle(g.sun))).toBeCloseTo(0, 9);
    }
  });

  // SIM-009.4 and the validation table: identical in both models. Tolerance 1e-9 rad, floating
  // point. The geocentric construction is built from its own angles, so that this can fail.
  it('gives the same direction to Mars as the model with the Sun in the middle', () => {
    for (const t of TIMES) {
      const h = heliocentric(MARS_PAIR, t);
      const g = geocentricOuter(MARS_PAIR, t);
      const seen = directionOf(h.earth, h.planet);
      expect(wrap(directionOf([0, 0], g.planet) - seen)).toBeCloseTo(0, 9);
      expect(norm(g.planet)).toBeCloseTo(norm(sub(h.planet, h.earth)), -2);
    }
  });
});

describe('circular models: angles seen from the Earth', () => {
  it('measures a direction counterclockwise from the x axis', () => {
    expect(directionOf([1, 1], [1, 3])).toBeCloseTo(Math.PI / 2, 12);
    expect(directionOf([1, 1], [0, 1])).toBeCloseTo(Math.PI, 12);
  });

  it('measures the angle between the Sun and a planet, from 0 to half a turn', () => {
    expect(separationAt([0, 0], [1, 0], [0, -2])).toBeCloseTo(Math.PI / 2, 12);
    const opposition = heliocentric(MARS_PAIR, 0);
    expect(separationAt(opposition.earth, [0, 0], opposition.planet)).toBeCloseTo(Math.PI, 9);
    const half = 0.5 / (1 / P.earth - 1 / P.mars);
    const conjunction = heliocentric(MARS_PAIR, half);
    expect(separationAt(conjunction.earth, [0, 0], conjunction.planet)).toBeCloseTo(0, 6);
  });
});
