import { describe, it, expect } from 'vitest';
import {
  comovingDistance,
  cosmicAge,
  lookbackTime,
  particleHorizon,
  radiationDensity,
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

// The density of radiation from the temperature of the microwave background, SIM-022: photons
// (Stefan-Boltzmann, rho = 4 sigma T^4 / c^3) and the neutrinos of the standard model (7/8 (4/11)^(4/3)
// per species). Reference: omega_gamma = Omega_gamma h^2 = 2.473e-5 for T0 = 2.7255 K, from a separate
// computation with CODATA 2022 sigma = 5.670374419e-8 and G = 6.67430e-11 (Python, double precision):
// Omega_gamma = 5.4438e-5 at h = 0.674; 1 + 0.22711 * 3.046 = 1.69177; Omega_r = 9.2096e-5.
describe('SIM-022 the density of radiation of the page', () => {
  const H0 = (67.4 * 1000) / 3.0856775814913673e22;
  it('is 9.21e-5 for H0 = 67.4, T0 = 2.7255 K and N_eff = 3.046', () => {
    const r = radiationDensity({ h0: H0, temperature: 2.7255, neutrinos: 3.046 });
    expect(r.photons).toBeCloseTo(5.4438e-5, 8);
    expect(r.photons * 0.674 ** 2).toBeCloseTo(2.473e-5, 8);
    expect(r.total).toBeCloseTo(9.2096e-5, 8);
  });
  it('has no neutrinos at N_eff = 0 and grows as T^4 and as 1 / H0^2', () => {
    const base = radiationDensity({ h0: H0, temperature: 2.7255, neutrinos: 0 });
    expect(base.total).toBe(base.photons);
    const hot = radiationDensity({ h0: H0, temperature: 2 * 2.7255, neutrinos: 0 });
    expect(hot.total / base.total).toBeCloseTo(16, 10);
    const fast = radiationDensity({ h0: 2 * H0, temperature: 2.7255, neutrinos: 0 });
    expect(base.total / fast.total).toBeCloseTo(4, 10);
  });
  it('refuses what is not a temperature, a rate or a number of species', () => {
    expect(() => radiationDensity({ h0: 0, temperature: 2.7, neutrinos: 3 })).toThrow(RangeError);
    expect(() => radiationDensity({ h0: H0, temperature: -1, neutrinos: 3 })).toThrow(RangeError);
    expect(() => radiationDensity({ h0: H0, temperature: 2.7, neutrinos: -1 })).toThrow(RangeError);
  });
});
