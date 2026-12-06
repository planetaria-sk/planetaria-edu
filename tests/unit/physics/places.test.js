import { describe, it, expect } from 'vitest';
import {
  PLACES,
  PLACE_NAMES,
  placeOf,
  MILKY_WAY_LIMIT,
  SMC_LIMIT,
} from '../../../site/lib/physics/places.js';
import { PARSEC } from '../../../site/lib/physics/constants.js';

// Owner, 2026-12-06 (chore c10): the three places of the distance map, each with a distance and
// its uncertainty as published. Sources, opened 2026-12-06 (abstract pages):
//  - Small Magellanic Cloud: Graczyk et al. 2020, ApJ, arXiv:2010.08754: "D_SMC=62.44 +/- 0.47
//    (stat.) +/- 0.81 (syst.) kpc".
//  - Andromeda galaxy: Riess, Fliri, Valls-Gabaud 2012, ApJ 745, 156, arXiv:1110.3769:
//    "mu_0=24.42 +/- 0.05 (statistical) +/- 0.03 (systematic), 765 +/- 28 kpc".
//  - Galactic centre: GRAVITY Collaboration 2019, A&A 625, L10, arXiv:1904.05721:
//    "R0 = 8178 +- 13(stat.) +- 22(sys.) pc".
describe('the three places of the distance map (SIM-007.2)', () => {
  it('names them from the Milky Way outwards', () => {
    expect(PLACE_NAMES).toEqual(['milkyWay', 'smc', 'andromeda']);
  });

  it('gives the distance of each as published, with its uncertainty', () => {
    expect(PLACES.smc).toMatchObject({ distance: 62440, statistical: 470, systematic: 810 });
    expect(PLACES.andromeda).toMatchObject({ distance: 765000, uncertainty: 28000 });
    expect(PLACES.milkyWay).toMatchObject({ centre: 8178, statistical: 13, systematic: 22 });
  });

  it('agrees with the published distance modulus of Andromeda, 24.42', () => {
    const modulus = 5 * Math.log10(PLACES.andromeda.distance / 10);
    expect(Math.abs(modulus - 24.42)).toBeLessThan(0.005);
  });

  it('says which place a distance lies in, and the limits are between the places', () => {
    expect(placeOf(500)).toBe('milkyWay');
    expect(placeOf(MILKY_WAY_LIMIT - 1)).toBe('milkyWay');
    expect(placeOf(MILKY_WAY_LIMIT)).toBe('smc');
    expect(placeOf(PLACES.smc.distance)).toBe('smc');
    expect(placeOf(SMC_LIMIT - 1)).toBe('smc');
    expect(placeOf(SMC_LIMIT)).toBe('andromeda');
    expect(placeOf(PLACES.andromeda.distance)).toBe('andromeda');
    expect(PLACES.smc.distance).toBeGreaterThan(MILKY_WAY_LIMIT);
    expect(PLACES.andromeda.distance).toBeGreaterThan(SMC_LIMIT);
    // The disc of the Milky Way, about 26 kpc across, with the Sun 8.2 kpc from its centre.
    expect(MILKY_WAY_LIMIT).toBeGreaterThan(PLACES.milkyWay.centre + 13000);
  });

  it('keeps the parsec of the model', () => {
    expect(PARSEC).toBeGreaterThan(3.08e16);
  });
});
