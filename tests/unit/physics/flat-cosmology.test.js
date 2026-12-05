// SIM-008 presets: angular diameter distances in a flat universe of matter and a cosmological
// constant (D. W. Hogg, Distance measures in cosmology, arXiv:astro-ph/9905116, eqs. 14, 15, 18
// and 19). All sources were opened on 2026-12-04.
import { describe, it, expect } from 'vitest';
import {
  angularDiameterDistance,
  comovingDistance,
} from '../../../site/lib/physics/flat-cosmology.js';
import { PARSEC, SPEED_OF_LIGHT } from '../../../site/lib/physics/constants.js';

const MPC = 1e6 * PARSEC;
const H0 = 70000 / MPC;
const COSMOLOGY = { h0: H0, omegaM: 0.3 };
const close = (value, reference, relative) =>
  expect(Math.abs(value / reference - 1), `${value} against ${reference}`).toBeLessThanOrEqual(
    relative,
  );

describe('SIM-008 distances in an expanding universe', () => {
  // A universe of matter alone has a closed form: D_C = 2 c/H0 (1 - 1/sqrt(1 + z)).
  it('agrees with the closed form of a universe of matter alone', () => {
    for (const z of [0.1, 1, 3]) {
      close(
        comovingDistance(z, { h0: H0, omegaM: 1 }),
        ((2 * SPEED_OF_LIGHT) / H0) * (1 - 1 / Math.sqrt(1 + z)),
        1e-9,
      );
    }
  });

  // Limousin et al. 2007 (arXiv:astro-ph/0612165): with this cosmology 1 arcsec is 3.035 kpc at
  // z = 0.18. 0.1 %: four figures.
  it('puts 3.035 kpc to an arcsecond at the redshift of Abell 1689', () => {
    close(
      (angularDiameterDistance(0.18, COSMOLOGY) * Math.PI) / 648000 / (1000 * PARSEC),
      3.035,
      1e-3,
    );
  });

  // Bettinelli et al. 2016 (arXiv:1605.03938), sect. 4.3: d_L = 951, d_S = 1192 and
  // d_LS = 498 Mpc/h for z = 0.581 and 1.165. 0.2 %: whole megaparsecs.
  it('gives the three distances of the ring in Sculptor', () => {
    const h = 0.7;
    close(angularDiameterDistance(0.581, COSMOLOGY) / MPC, 951 / h, 2e-3);
    close(angularDiameterDistance(1.165, COSMOLOGY) / MPC, 1192 / h, 2e-3);
    close(angularDiameterDistance(1.165, COSMOLOGY, 0.581) / MPC, 498 / h, 2e-3);
  });

  it('is nothing from a place to itself, and refuses a backward pair', () => {
    expect(angularDiameterDistance(0.5, COSMOLOGY, 0.5)).toBe(0);
    expect(comovingDistance(0, COSMOLOGY)).toBe(0);
    expect(() => angularDiameterDistance(0.5, COSMOLOGY, 1)).toThrow(RangeError);
    expect(() => comovingDistance(-1, COSMOLOGY)).toThrow(RangeError);
    expect(() => comovingDistance(1, { h0: 0, omegaM: 0.3 })).toThrow(RangeError);
    expect(() => comovingDistance(1, { h0: H0, omegaM: 1.5 })).toThrow(RangeError);
  });
});
