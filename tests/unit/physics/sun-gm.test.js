import { describe, it, expect } from 'vitest';
import { SUN_GM } from '../../../site/lib/physics/constants.js';

describe("constants: the Sun's gravitational parameter", () => {
  // JPL SSD, "Astrodynamic Parameters" (DE440), https://ssd.jpl.nasa.gov/astro_par.html,
  // opened 2026-12-03: 1.32712440041279419e20 m^3 s^-2.
  it('equals the cited digits', () => {
    expect(SUN_GM).toBe(Number('1.32712440041279419e20'));
  });
});
