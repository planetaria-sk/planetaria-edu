import { describe, it, expect } from 'vitest';
import * as cepheid from '../../../site/lib/physics/cepheid.js';
import { PARSEC, SECONDS_PER_DAY as DAY } from '../../../site/lib/physics/constants.js';

const {
  PL_CALIBRATION,
  LIGHT_CURVE,
  absoluteMagnitude,
  apparentMagnitude,
  distanceFromMagnitudes,
  distanceRatioFromBrightness,
  flux,
  fluxRatio,
  luminosityRatio,
  magnitudeOffset,
  lightCurveExtent,
} = cepheid;

const pc = (parsecs) => parsecs * PARSEC;

// G. F. Benedict et al., Astronomical Journal 133, 1810 (2007), arXiv:astro-ph/0612465, opened
// 2026-12-05: Table 12, column B07, band V: M = a + b (log10 P - 1), a = -4.05 +- 0.02,
// b = -2.43 +- 0.12; section 6.1: standard deviation of the residuals 0.10 mag; ten Galactic
// Cepheids with average [Fe/H] = 0.02, periods of Table 2 from 3.72819 to 35.551341 days.
describe('physics: the period-luminosity calibration (SIM-007.4)', () => {
  it('holds the coefficients, errors, scatter and sample of the paper', () => {
    expect(PL_CALIBRATION).toMatchObject({
      zeroPoint: -4.05,
      zeroPointError: 0.02,
      slope: -2.43,
      slopeError: 0.12,
      scatter: 0.1,
      metallicity: 0.02,
      stars: 10,
    });
    expect(PL_CALIBRATION.pivotPeriod).toBe(10 * DAY);
    expect(PL_CALIBRATION.samplePeriods.min / DAY).toBeCloseTo(3.72819, 5);
    expect(PL_CALIBRATION.samplePeriods.max / DAY).toBeCloseTo(35.551341, 5);
  });

  // The relation itself, evaluated by hand: at the pivot the zero point, a decade above it one
  // slope more. Tolerance: floating point only.
  it('gives the absolute magnitude of a period', () => {
    expect(absoluteMagnitude(10 * DAY)).toBeCloseTo(-4.05, 12);
    expect(absoluteMagnitude(100 * DAY)).toBeCloseTo(-6.48, 12);
    expect(absoluteMagnitude(1 * DAY)).toBeCloseTo(-1.62, 12);
  });

  it('is brighter for a longer period (SIM-007.6)', () => {
    expect(absoluteMagnitude(30 * DAY)).toBeLessThan(absoluteMagnitude(5 * DAY));
  });

  // Table 11 of the paper: delta Cephei, M_V = -3.47 +- 0.11, period 5.36627 d (Table 2). A member
  // of the sample, so a consistency check, not an independent one. Tolerance: the star's own
  // uncertainty.
  it('reproduces delta Cephei, a star of its sample, within that star uncertainty', () => {
    expect(Math.abs(absoluteMagnitude(5.36627 * DAY) - -3.47)).toBeLessThan(0.11);
  });

  it('refuses a period that is not positive', () => {
    expect(() => absoluteMagnitude(0)).toThrow(RangeError);
    expect(() => absoluteMagnitude(NaN)).toThrow(RangeError);
  });
});

describe('physics: brightness and distance (SIM-007.5, .6)', () => {
  it('flux falls with the square of the distance', () => {
    expect(flux(1e29, 2 * pc(1000)) / flux(1e29, pc(1000))).toBeCloseTo(1 / 4, 12);
    expect(flux(4 * Math.PI, 1)).toBeCloseTo(1, 12);
  });

  it('a star twice as far gives a quarter of the flux', () => {
    const near = apparentMagnitude(-4, pc(1000));
    const far = apparentMagnitude(-4, pc(2000));
    expect(fluxRatio(far, near)).toBeCloseTo(1 / 4, 12);
  });

  it('ten times as far is five magnitudes fainter', () => {
    expect(apparentMagnitude(-4, pc(10000)) - apparentMagnitude(-4, pc(1000))).toBeCloseTo(5, 12);
  });

  it('at ten parsecs the apparent magnitude is the absolute one', () => {
    expect(apparentMagnitude(-3.2, pc(10))).toBeCloseTo(-3.2, 12);
  });

  it('recovers a distance from the two magnitudes', () => {
    expect(distanceFromMagnitudes(apparentMagnitude(-4, pc(2345)), -4) / PARSEC).toBeCloseTo(
      2345,
      8,
    );
  });

  it('equal periods: the ratio of the distances is the root of the ratio of the fluxes', () => {
    const a = apparentMagnitude(-4, pc(800));
    const b = apparentMagnitude(-4, pc(2000));
    expect(distanceRatioFromBrightness(a, b)).toBeCloseTo(2.5, 12);
    expect(distanceRatioFromBrightness(a, b)).toBeCloseTo(Math.sqrt(fluxRatio(a, b)), 12);
  });

  it('compares luminosities: five magnitudes are a factor of a hundred', () => {
    expect(luminosityRatio(-2, -7)).toBeCloseTo(100, 9);
    expect(luminosityRatio(-4, -4)).toBe(1);
  });

  it('refuses a distance that is not positive', () => {
    expect(() => apparentMagnitude(-4, 0)).toThrow(RangeError);
    expect(() => flux(1, -1)).toThrow(RangeError);
  });
});

// The check star of the requirement, independent of the calibration: RS Puppis, whose distance
// was measured from the light echoes in its nebula. P. Kervella et al., Astronomy & Astrophysics
// 572, A7 (2014), arXiv:1408.1697, opened 2026-12-05: d = 1910 +- 80 pc; period 41.5117 d (sect.
// 2.4.1); intensity-mean <V> = 7.119, E(B-V) = 0.457 +- 0.009, R_V = 3.1 (sect. 5.2).
describe('physics: a measured Cepheid recovered from its period and mean magnitude', () => {
  const extinction = 3.1 * 0.457;
  const found = (a = extinction) =>
    distanceFromMagnitudes(7.119 - a, absoluteMagnitude(41.5117 * DAY)) / PARSEC;

  // Tolerance, two standard deviations of the combined uncertainty in the distance modulus:
  // scatter of the relation 0.10, slope 0.12 over 0.62 decades (0.07), the measured distance
  // (0.09), zero point and reddening (0.04): 0.16 mag, doubled 0.32 mag. The period lies a little
  // beyond the longest of the sample.
  it('RS Puppis, with its extinction taken out, within two combined uncertainties', () => {
    const difference = 5 * Math.log10(found() / 1910);
    expect(Math.abs(difference)).toBeLessThan(0.32);
    expect(found()).toBeGreaterThan(1650);
    expect(found()).toBeLessThan(2210);
  });

  // What neglecting extinction does to a real star: the page says that its model stars have none.
  it('would be far too distant if the extinction were neglected', () => {
    expect(found(0) / 1910).toBeGreaterThan(1.7);
  });
});

// The page quotes the distance of the check star by the model; the observed values it starts from
// are those of the paper above.
describe('physics: the measured star the page quotes', () => {
  it('holds the observed values of RS Puppis and gives its distance by the relation', () => {
    const { CHECK_STAR, distanceOfCheckStar } = cepheid;
    expect(CHECK_STAR).toMatchObject({
      name: 'RS Puppis',
      meanMagnitude: 7.119,
      reddening: 0.457,
      totalToSelective: 3.1,
    });
    expect(CHECK_STAR.period / DAY).toBeCloseTo(41.5117, 6);
    expect(CHECK_STAR.measuredDistance / PARSEC).toBeCloseTo(1910, 8);
    const expected = 10 * 10 ** ((7.119 - 3.1 * 0.457 - absoluteMagnitude(41.5117 * DAY)) / 5);
    expect(distanceOfCheckStar() / PARSEC).toBeCloseTo(expected, 8);
  });
});

// The shape: V-band Fourier parameters of U Aquilae, V. Hocde et al., Astronomy & Astrophysics
// 671, A157 (2023), arXiv:2301.00229, Table 3, opened 2026-12-05: A1 = 0.322, phi21 = 3.306,
// phi31 = 5.891, phi41 = 5.656, R21 = 0.345, R31 = 0.146, R41 = 0.028, period 7.024 d.
describe('physics: the shape of the light curve (SIM-007.3)', () => {
  const N = 3600;
  const samples = Array.from({ length: N }, (_, i) => magnitudeOffset(i / N));
  /** Amplitude and phase of harmonic k of the sampled curve, as a sine series. */
  const harmonic = (k) => {
    let s = 0;
    let c = 0;
    samples.forEach((m, i) => {
      s += m * Math.sin((2 * Math.PI * k * i) / N);
      c += m * Math.cos((2 * Math.PI * k * i) / N);
    });
    return { amplitude: (2 / N) * Math.hypot(s, c), phase: Math.atan2(c, s) };
  };
  const turn = (x) => ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

  it('names the star it is taken from', () => {
    expect(LIGHT_CURVE.star).toBe('U Aql');
    expect(LIGHT_CURVE.period / DAY).toBeCloseTo(7.024, 6);
  });

  it('has the published amplitude ratios and phase differences', () => {
    const first = harmonic(1);
    expect(first.amplitude).toBeCloseTo(0.322, 6);
    for (const [k, ratio, difference] of [
      [2, 0.345, 3.306],
      [3, 0.146, 5.891],
      [4, 0.028, 5.656],
    ]) {
      const h = harmonic(k);
      expect(h.amplitude / first.amplitude).toBeCloseTo(ratio, 6);
      expect(turn(h.phase - k * first.phase)).toBeCloseTo(difference, 6);
    }
    expect(harmonic(5).amplitude).toBeLessThan(1e-9);
  });

  it('is brightest at phase 0 and repeats', () => {
    expect(Math.min(...samples)).toBeGreaterThanOrEqual(magnitudeOffset(0) - 1e-9);
    expect(magnitudeOffset(1.25)).toBeCloseTo(magnitudeOffset(0.25), 12);
    expect(magnitudeOffset(-0.75)).toBeCloseTo(magnitudeOffset(0.25), 12);
  });

  // General Catalogue of Variable Stars 5.1 (VizieR B/gcvs, opened 2026-12-05), U Aql: V from
  // 6.03 to 6.83 mag, rise from minimum to maximum light 26 % of the period. Tolerance: four
  // harmonics only, and other observations than those of the fit: 0.07 of the period, 0.05 mag.
  it('rises fast and declines slowly, as the catalogue says of this star', () => {
    const extent = lightCurveExtent();
    expect(Math.abs(extent.riseFraction - 0.26)).toBeLessThan(0.07);
    expect(extent.riseFraction).toBeLessThan(0.5);
    expect(Math.abs(extent.faintest - extent.brightest - (6.83 - 6.03))).toBeLessThan(0.05);
    expect(extent.brightest).toBeCloseTo(Math.min(...samples), 5);
    expect(extent.faintest).toBeCloseTo(Math.max(...samples), 5);
  });

  // The convention of the phases. A. Bhardwaj et al., MNRAS 447, 3342 (2015), arXiv:1412.4891,
  // fit a stated SINE series; VizieR J/MNRAS/447/3342/table2a (opened 2026-12-05) gives for U Aql
  // in V, from the same photometry (Berdnikov 2008): A1 = 0.32196, R21 = 0.33818, R31 = 0.13589,
  // phi21 = 3.29238, phi31 = 5.90958. A cosine series would have phi21 and phi31 larger by pi / 2
  // and pi. Tolerance: two fits of one star with different orders: 0.001 mag, 0.012 in the
  // ratios, 0.025 rad in the phases.
  it('follows the sine series of a second source that states its convention', () => {
    const first = harmonic(1);
    expect(Math.abs(first.amplitude - 0.32196)).toBeLessThan(0.001);
    for (const [k, ratio, difference] of [
      [2, 0.33818, 3.29238],
      [3, 0.13589, 5.90958],
    ]) {
      const h = harmonic(k);
      expect(Math.abs(h.amplitude / first.amplitude - ratio)).toBeLessThan(0.012);
      expect(Math.abs(turn(h.phase - k * first.phase) - difference)).toBeLessThan(0.025);
    }
  });

  // The mean of the flux over a period is the flux of the mean magnitude, so that the calibrated
  // magnitude is the intensity mean, as the magnitudes it was found from.
  it('averages to the mean flux over a period', () => {
    const mean = samples.reduce((sum, m) => sum + 10 ** (-0.4 * m), 0) / N;
    expect(mean).toBeCloseTo(1, 9);
  });
});
