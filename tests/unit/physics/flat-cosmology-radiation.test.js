import { describe, it, expect } from 'vitest';
import {
  comovingDistance,
  cosmicAge,
  lookbackTime,
  particleHorizon,
} from '../../../site/lib/physics/flat-cosmology.js';
import { LIGHT_YEAR, PARSEC } from '../../../site/lib/physics/constants.js';

const MPC = 1e6 * PARSEC;
const kmsMpc = (h) => (h * 1000) / MPC;

describe('radiation in the flat cosmology (SIM-022, the edge of the observable universe)', () => {
  it('leaves every existing distance as it was: radiation defaults to none', () => {
    const base = { h0: kmsMpc(70), omegaM: 0.3 };
    expect(comovingDistance(1, { ...base, omegaR: 0 })).toBe(comovingDistance(1, base));
  });

  // Gott et al. 2005, arXiv:astro-ph/0310571: H0 = 71, Omega_m = 0.27 - Omega_r with
  // Omega_r = 8.35e-5, flat; "Its co-moving radius is 14.0 Gpc." (to the microwave background).
  it('gives the comoving radius to the microwave background that Gott et al. publish', () => {
    const cosmology = { h0: kmsMpc(71), omegaM: 0.27 - 8.35e-5, omegaR: 8.35e-5 };
    const gpc = comovingDistance(1089, cosmology) / (1e3 * MPC);
    expect(gpc).toBeGreaterThan(13.8);
    expect(gpc).toBeLessThan(14.2);
  });

  // Davis and Lineweaver 2004, astro-ph/0310808, Fig. 1: "about 46 Glyr, the current distance to
  // the particle horizon", for (Omega_M, Omega_Lambda) = (0.3, 0.7), H0 = 70 (one significant
  // figure for the parameters, so a tolerance of 1 Gly).
  it('gives the particle horizon that Davis and Lineweaver publish', () => {
    const horizon = particleHorizon({ h0: kmsMpc(70), omegaM: 0.3, omegaR: 8.35e-5 });
    expect(horizon / (1e9 * LIGHT_YEAR)).toBeGreaterThan(45);
    expect(horizon / (1e9 * LIGHT_YEAR)).toBeLessThan(47);
  });

  it('is farther than the microwave background, and smaller for a greater rate', () => {
    const slow = { h0: kmsMpc(67.4), omegaM: 0.315, omegaR: 8.35e-5 };
    const fast = { ...slow, h0: kmsMpc(73.04) };
    expect(particleHorizon(slow)).toBeGreaterThan(comovingDistance(1090, slow));
    expect(particleHorizon(fast) / particleHorizon(slow)).toBeCloseTo(67.4 / 73.04, 9);
  });

  it('refuses what is not a flat universe with radiation', () => {
    expect(() => particleHorizon({ h0: 0, omegaM: 0.3, omegaR: 1e-4 })).toThrow(RangeError);
    expect(() => particleHorizon({ h0: 2e-18, omegaM: 0.3, omegaR: -1 })).toThrow(RangeError);
    expect(() => particleHorizon({ h0: 2e-18, omegaM: 0.3, omegaR: 0 })).toThrow(RangeError);
    expect(() => comovingDistance(1, { h0: 2e-18, omegaM: 0.3, omegaR: 0.9 })).toThrow(RangeError);
  });
});

const GYR = 1e9 * 365.25 * 86400;

describe('the age of the universe and the light travel time (SIM-022.12)', () => {
  // Planck 2018 VI, arXiv:1807.06209, Table 2: the age of the universe 13.797 +- 0.023 Gyr, for
  // H0 = 67.4 and Omega_m = 0.315 (with the radiation and neutrinos the paper models; ours has
  // only the radiation of Gott et al., so a tolerance of 0.1 Gyr).
  const planck = { h0: kmsMpc(67.4), omegaM: 0.315, omegaR: 9.1e-5 };

  it('gives the age of the universe that Planck publishes', () => {
    expect(Math.abs(cosmicAge(0, planck) / GYR - 13.797)).toBeLessThan(0.1);
  });

  // ESA/Webb for JADES-GS-z14-0, z = 14.32: "only 290 million years after the Big Bang".
  it('gives the age at the redshift of the farthest galaxy that ESA publishes', () => {
    const age = cosmicAge(14.32, planck) / GYR;
    expect(age).toBeGreaterThan(0.27);
    expect(age).toBeLessThan(0.31);
  });

  it('the light travel time is the age now less the age then, and shorter than the comoving distance over c', () => {
    const z = 2.26;
    expect(lookbackTime(z, planck)).toBeCloseTo(cosmicAge(0, planck) - cosmicAge(z, planck), 3);
    expect(lookbackTime(0, planck)).toBe(0);
    expect(299792458 * lookbackTime(z, planck)).toBeLessThan(comovingDistance(z, planck));
  });

  it('refuses a redshift below zero or a universe without radiation', () => {
    expect(() => cosmicAge(-1, planck)).toThrow(RangeError);
    expect(() => cosmicAge(1, { ...planck, omegaR: 0 })).toThrow(RangeError);
  });
});
