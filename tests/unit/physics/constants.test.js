import { describe, it, expect } from 'vitest';
import {
  SPEED_OF_LIGHT,
  ASTRONOMICAL_UNIT,
  SOLAR_RADIUS,
  DISRUPTION_ANGLE,
  SECONDS_PER_DAY,
} from '../../../site/lib/physics/constants.js';

describe('constants: the sourced values', () => {
  // NIST CODATA, https://physics.nist.gov/cgi-bin/cuu/Value?c (opened 2026-12-02), exact.
  it('speed of light is 299 792 458 m/s', () => {
    expect(SPEED_OF_LIGHT).toBe(299792458);
  });

  // IAU 2012 Resolution B2 (opened 2026-12-02), exact.
  it('astronomical unit is 149 597 870 700 m', () => {
    expect(ASTRONOMICAL_UNIT).toBe(149597870700);
  });

  // IAU 2015 Resolution B3 (opened 2026-12-02): nominal solar radius 6.957e8 m.
  it('nominal solar radius is 695 700 km', () => {
    expect(SOLAR_RADIUS).toBe(695700000);
  });

  // Planning assumption: McBrayer, Chai, Judd, NTRS 20220013418, p. 2 (opened 2026-12-02).
  it('disruption angle is 2 degrees, in radians', () => {
    expect(DISRUPTION_ANGLE).toBeCloseTo((2 * Math.PI) / 180, 15);
  });

  it('a day is 86 400 s', () => {
    expect(SECONDS_PER_DAY).toBe(86400);
  });
});
