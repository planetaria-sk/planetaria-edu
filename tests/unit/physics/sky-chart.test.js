import { describe, it, expect } from 'vitest';
import { DEGREE } from '../../../site/lib/physics/angles.js';
import { chartOffsets } from '../../../site/lib/physics/sky-chart.js';

// A flat chart about a centre: the distance of a star from the centre is its true angle (azimuthal
// equidistant), its bearing the position angle from the north through the east.
describe('chartOffsets', () => {
  const centre = { ra: 100 * DEGREE, dec: 40 * DEGREE };

  it('puts the centre at the origin', () => {
    const [o] = chartOffsets(centre, [centre]);
    expect(o.rho).toBeCloseTo(0, 12);
    expect(o.east).toBeCloseTo(0, 12);
    expect(o.north).toBeCloseTo(0, 12);
  });

  it('puts a star due north of the centre straight up, at its true angle', () => {
    const [o] = chartOffsets(centre, [{ ra: centre.ra, dec: centre.dec + 2 * DEGREE }]);
    expect(o.rho / DEGREE).toBeCloseTo(2, 9);
    expect(o.north / DEGREE).toBeCloseTo(2, 9);
    expect(Math.abs(o.east)).toBeLessThan(1e-12);
    expect(o.pa).toBeCloseTo(0, 9);
  });

  it('puts a star due east of the centre to the east, a quarter turn from the north', () => {
    const [o] = chartOffsets(centre, [{ ra: centre.ra + 1 * DEGREE, dec: centre.dec }]);
    // (the great circle bends towards the pole, by a third of a degree here)
    expect(Math.abs(o.pa / DEGREE - 90)).toBeLessThan(0.5);
    expect(o.east).toBeGreaterThan(0);
    // 1 degree of right ascension at declination 40 degrees is cos(40) degrees on the sky.
    expect(o.rho / DEGREE).toBeCloseTo(Math.cos(40 * DEGREE), 3);
  });

  it('gives the same distances for any turn of the sky about the centre', () => {
    const a = { ra: centre.ra + 2 * DEGREE, dec: centre.dec + 1 * DEGREE };
    const b = { ra: centre.ra - 3 * DEGREE, dec: centre.dec - 2 * DEGREE };
    const [oa, ob] = chartOffsets(centre, [a, b]);
    expect(Math.hypot(oa.east, oa.north)).toBeCloseTo(oa.rho, 12);
    expect(Math.hypot(ob.east, ob.north)).toBeCloseTo(ob.rho, 12);
  });
});
