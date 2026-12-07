// SIM-022: the accumulated uncertainty, the range of a distance and the arithmetic of the worked
// examples.
import { describe, it, expect } from 'vitest';
import {
  accumulate,
  distanceFromModulus,
  distanceFromRedshift,
  distanceFromRoundTrip,
  rangeOf,
  recessionSpeed,
  roundTripTime,
  percentOfMagnitudes,
} from '../../../site/lib/physics/ladder.js';
import { OBJECTS } from '../../../site/lib/physics/ladder-data.js';
import { distanceFromMagnitudes } from '../../../site/lib/physics/cepheid.js';
import { PARSEC, SPEED_OF_LIGHT } from '../../../site/lib/physics/constants.js';

const MPC = 1e6 * PARSEC;
const dist = (id) => OBJECTS.find((o) => o.id === id).distance;

describe('SIM-022.6 the accumulated uncertainty', () => {
  // Pythagorean triples: the root of the sum of squares is exact.
  it('is the root of the sum of the squares of the rungs up to and including each', () => {
    expect(accumulate([3, 4, 12])).toEqual([3, 5, 13]);
    expect(accumulate([0.001, 1, 1, 1.2, 0.5])[4]).toBeCloseTo(
      Math.sqrt(0.000001 + 1 + 1 + 1.44 + 0.25),
      12,
    );
  });

  it('never falls as a rung is added and is the first value for the first rung', () => {
    const acc = accumulate([2, 0.001, 5, 0.5]);
    expect(acc[0]).toBe(2);
    for (let i = 1; i < acc.length; i++) expect(acc[i]).toBeGreaterThanOrEqual(acc[i - 1]);
  });

  it('refuses a negative uncertainty and a list that is not numbers', () => {
    expect(() => accumulate([1, -1])).toThrow(RangeError);
    expect(() => accumulate([1, NaN])).toThrow(RangeError);
  });
});

describe('SIM-022.7 the range of a distance', () => {
  it('is the distance times one plus or minus the share, for a share in per cent', () => {
    expect(rangeOf(100, 5)).toEqual({ low: 95, high: 105, share: 0.05 });
    expect(rangeOf(765, 0).low).toBe(765);
  });

  it('refuses a share of 100 per cent or more, which would take the distance below zero', () => {
    expect(() => rangeOf(100, 100)).toThrow(RangeError);
    expect(() => rangeOf(100, -1)).toThrow(RangeError);
  });
});

describe('SIM-022.5 the arithmetic of the worked examples', () => {
  // A pulse sent to the Moon and back takes 2 x 385 000.6 km / c = 2.568 s; Murphy 2013 gives
  // "2.56 s of round-trip light travel time".
  it('radar: the round trip to the Moon, and the distance back from the time', () => {
    const t = roundTripTime(dist('moon'));
    expect(t).toBeCloseTo((2 * 385000.6e3) / SPEED_OF_LIGHT, 12);
    expect(Math.abs(t - 2.56)).toBeLessThan(0.01);
    expect(distanceFromRoundTrip(t)).toBeCloseTo(dist('moon'), 3);
    expect(() => roundTripTime(-1)).toThrow(RangeError);
    expect(() => distanceFromRoundTrip(0)).toThrow(RangeError);
  });

  // m - M = 5 log10(d / 10 pc): the same function as the page on Cepheids. With the standardised
  // brightness of the supernovae of Coma, m = 15.712 (Scolnic et al. 2025), and M = -19.253
  // (Riess et al. 2022) the distance is 98.4 Mpc; the published distance is 98.5 +- 2.2 Mpc.
  it('supernovae: the distance of Coma from the modulus agrees with the published 98.5 +- 2.2 Mpc', () => {
    const d = distanceFromModulus(15.712, -19.253);
    expect(d).toBe(distanceFromMagnitudes(15.712, -19.253));
    expect(Math.abs(d / MPC - 98.5)).toBeLessThanOrEqual(2.2);
  });

  it('converts a magnitude error into a share of a distance: 0.027 mag is 1.24 per cent', () => {
    expect(percentOfMagnitudes(0.027)).toBeCloseTo(1.2434, 3);
    expect(percentOfMagnitudes(0)).toBe(0);
  });

  // v = c z and d = v / H0. For z = 0.0233 and 73.04 km/s/Mpc: 95.6 Mpc. A flat universe with
  // matter density 0.315 gives 95.1 Mpc (comoving distance): 1 per cent apart at this small z.
  it('redshift: v = cz, d = v / H0, within 1 per cent of the full distance at a small redshift', () => {
    expect(recessionSpeed(0.0233)).toBeCloseTo(0.0233 * SPEED_OF_LIGHT, 6);
    const h0 = (73.04 * 1000) / MPC;
    const d = distanceFromRedshift(0.0233, h0);
    expect(d / MPC).toBeCloseTo(95.63, 2);
    expect(Math.abs(d / (95.106 * MPC) - 1)).toBeLessThan(0.01);
    expect(() => distanceFromRedshift(0.01, 0)).toThrow(RangeError);
    expect(() => recessionSpeed(-0.1)).toThrow(RangeError);
  });
});
