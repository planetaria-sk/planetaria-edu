// SIM-022: which rungs reach a distance, the chain beneath a rung, the shared bands, the
// accumulated uncertainty and the scaling of the rate of expansion.
import { describe, it, expect } from 'vitest';
import {
  accumulate,
  bandBetween,
  chainTo,
  distanceFromModulus,
  distanceFromRedshift,
  distanceFromRoundTrip,
  rangeOf,
  rateRange,
  rateScaled,
  reaches,
  recessionSpeed,
  roundTripTime,
  rungsReaching,
  scaleToMatch,
  topRung,
  percentOfMagnitudes,
} from '../../../site/lib/physics/ladder.js';
import { OBJECTS, RUNGS } from '../../../site/lib/physics/ladder-data.js';
import { distanceFromMagnitudes } from '../../../site/lib/physics/cepheid.js';
import { PARSEC, SPEED_OF_LIGHT } from '../../../site/lib/physics/constants.js';

const MPC = 1e6 * PARSEC;
const dist = (id) => OBJECTS.find((o) => o.id === id).distance;
const rung = (id) => RUNGS.find((r) => r.id === id);

describe('SIM-022.4 which rungs reach an object', () => {
  // What each object is reached by follows from the bars (the ranges of the sources), by hand.
  const EXPECTED = {
    moon: ['radar'],
    sun: ['radar'],
    saturn: ['radar'],
    proxima: ['parallax'],
    pleiades: ['parallax'],
    centre: ['cepheids'],
    smc: ['cepheids'],
    andromeda: ['cepheids'],
    virgo: ['cepheids', 'supernovae'],
    coma: ['supernovae', 'redshift'],
    distant: ['redshift'],
  };

  it('lists, for each object, the rungs whose range holds its distance', () => {
    for (const [id, rungs] of Object.entries(EXPECTED)) {
      expect(rungsReaching(dist(id)), id).toEqual(rungs);
    }
  });

  it('the highest of them is the top of its chain', () => {
    const tops = Object.fromEntries(Object.entries(EXPECTED).map(([id, r]) => [id, r.at(-1)]));
    for (const [id, top] of Object.entries(tops)) expect(topRung(dist(id)), id).toBe(top);
  });

  it('holds the edges of a bar as inside and a distance beyond every bar as reached by none', () => {
    expect(reaches('radar', rung('radar').from)).toBe(true);
    expect(reaches('radar', rung('radar').to)).toBe(true);
    expect(reaches('radar', rung('radar').to * 1.0001)).toBe(false);
    expect(rungsReaching(1)).toEqual([]);
    expect(topRung(1)).toBeNull();
  });

  it('refuses a rung it does not know', () => {
    expect(() => reaches('telescope', 1)).toThrow(RangeError);
  });
});

describe('SIM-022.4 the chain beneath a rung', () => {
  it('is the rung and every rung below it, from the bottom', () => {
    expect(chainTo('radar')).toEqual(['radar']);
    expect(chainTo('cepheids')).toEqual(['radar', 'parallax', 'cepheids']);
    expect(chainTo('redshift')).toEqual([
      'radar',
      'parallax',
      'cepheids',
      'supernovae',
      'redshift',
    ]);
    expect(() => chainTo('telescope')).toThrow(RangeError);
  });
});

describe('SIM-022.3 the band two neighbouring rungs share', () => {
  it('has none between radar and parallax: the link is the astronomical unit', () => {
    expect(bandBetween('radar', 'parallax')).toBeNull();
  });

  it('is where the upper bar starts to where the lower one ends, or what both hold', () => {
    expect(bandBetween('parallax', 'cepheids')).toEqual({
      from: rung('cepheids').from,
      to: rung('parallax').to,
    });
    expect(bandBetween('cepheids', 'supernovae')).toEqual({
      from: rung('supernovae').from,
      to: rung('cepheids').to,
    });
    expect(bandBetween('supernovae', 'redshift')).toEqual({
      from: rung('redshift').from,
      to: rung('supernovae').to,
    });
  });

  it('refuses two rungs that are not neighbours, or the wrong way round', () => {
    expect(() => bandBetween('radar', 'cepheids')).toThrow(RangeError);
    expect(() => bandBetween('cepheids', 'parallax')).toThrow(RangeError);
  });
});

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

describe('SIM-022.8 the rate of expansion against the distances', () => {
  it('is inversely proportional to the distances: distances 10 per cent greater, the rate 1/1.1', () => {
    expect(rateScaled(73.04, 1.1)).toBeCloseTo(73.04 / 1.1, 12);
    expect(rateScaled(73.04, 1)).toBe(73.04);
    expect(() => rateScaled(73.04, 0)).toThrow(RangeError);
  });

  it('the range of the rate for an uncertainty of the scale of 5 per cent', () => {
    const { low, high } = rateRange(73.04, 5);
    expect(low).toBeCloseTo(73.04 / 1.05, 12);
    expect(high).toBeCloseTo(73.04 / 0.95, 12);
    expect(rateRange(73.04, 0)).toEqual({ low: 73.04, high: 73.04 });
    expect(() => rateRange(73.04, 100)).toThrow(RangeError);
  });

  // 73.04 / 67.4 = 1.0837: the ladder's distances would all have to be 8.4 per cent greater.
  it('the factor that would bring the ladder to the rate of the early universe', () => {
    expect(scaleToMatch(73.04, 67.4)).toBeCloseTo(1.08368, 5);
    expect(rateScaled(73.04, scaleToMatch(73.04, 67.4))).toBeCloseTo(67.4, 12);
  });
});

describe('SIM-022.5 the arithmetic of the worked examples', () => {
  // A pulse sent to the Moon and back takes 2 x 384 400 km / c = 2.5645 s; a textbook figure of
  // the round trip is "about 2.5 seconds" (the Apollo reflectors).
  it('radar: the round trip to the Moon, and the distance back from the time', () => {
    const t = roundTripTime(dist('moon'));
    expect(t).toBeCloseTo((2 * 384400e3) / SPEED_OF_LIGHT, 12);
    expect(t).toBeGreaterThan(2.5);
    expect(t).toBeLessThan(2.6);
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
