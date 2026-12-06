/**
 * Classical Cepheids and distance (SIM-007): the period-luminosity relation, brightness against
 * distance, and the shape of the light curve. Pure functions, SI units: periods in seconds,
 * distances in metres. Magnitudes are visual (band V). No interstellar extinction.
 * See docs/models/cepheid-distance.md.
 */

import { PARSEC, SECONDS_PER_DAY } from './constants.js';
import { findExtrema } from './extrema.js';

/** The distance at which the apparent magnitude of a star is its absolute one: 10 pc. */
export const ABSOLUTE_DISTANCE = 10 * PARSEC;

/**
 * M_V = zeroPoint + slope * log10(P / pivotPeriod), the mean absolute visual magnitude of a
 * classical Cepheid of period P. G. F. Benedict et al., "Hubble Space Telescope Fine Guidance
 * Sensor Parallaxes of Galactic Cepheid Variable Stars: Period-Luminosity Relations",
 * Astronomical Journal 133, 1810 (2007), arXiv:astro-ph/0612465, Table 12 (column B07), Table 2
 * and section 6.1, opened 2026-12-05. Ten Galactic Cepheids of nearly solar metallicity;
 * `scatter` is the standard deviation of their residuals, mag. The erratum (AJ 133, 2908)
 * corrects only the list of references.
 */
export const PL_CALIBRATION = Object.freeze({
  zeroPoint: -4.05,
  zeroPointError: 0.02,
  slope: -2.43,
  slopeError: 0.12,
  pivotPeriod: 10 * SECONDS_PER_DAY,
  scatter: 0.1,
  metallicity: 0.02,
  stars: 10,
  samplePeriods: Object.freeze({
    min: 3.72819 * SECONDS_PER_DAY,
    max: 35.551341 * SECONDS_PER_DAY,
  }),
});

/**
 * The shape of the light curve: the Fourier parameters of the visual light curve of the
 * classical Cepheid U Aquilae. V. Hocde, R. Smolec, P. Moskalik, O. Ziolkowska and R. Singh
 * Rathour, "Metallicity estimation of MW, SMC and LMC classical Cepheids from the shape of the
 * V- and I-band light curves", Astronomy & Astrophysics 671, A157 (2023), arXiv:2301.00229,
 * Table 3, opened 2026-12-05. `amplitude` is A1 in magnitudes; each term has the ratio
 * R_k1 = A_k / A1 and the phase difference phi_k1 = phi_k - k phi_1.
 *
 * The terms are summed as a SINE series, the convention of the tabulated phases: the paper prints
 * its equation 2 with cosines, but A. Bhardwaj et al., MNRAS 447, 3342 (2015), arXiv:1412.4891,
 * who state a sine series, find for the same star from the same photometry phi21 = 3.292 and
 * phi31 = 5.910 (VizieR J/MNRAS/447/3342, opened 2026-12-05). A cosine series of that curve would
 * have 4.863 and 2.768. See the model page.
 */
export const LIGHT_CURVE = Object.freeze({
  star: 'U Aql',
  period: 7.024 * SECONDS_PER_DAY,
  amplitude: 0.322,
  terms: Object.freeze(
    [
      { order: 1, ratio: 1, phase: 0 },
      { order: 2, ratio: 0.345, phase: 3.306 },
      { order: 3, ratio: 0.146, phase: 5.891 },
      { order: 4, ratio: 0.028, phase: 5.656 },
    ].map((term) => Object.freeze(term)),
  ),
});

/** @param {number} value @param {string} name */
function assertPositive(value, name) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive finite number, got ${value}`);
  }
}

/** The mean absolute visual magnitude of a classical Cepheid. @param {number} period s */
export function absoluteMagnitude(period) {
  assertPositive(period, 'period');
  const { zeroPoint, slope, pivotPeriod } = PL_CALIBRATION;
  return zeroPoint + slope * Math.log10(period / pivotPeriod);
}

/**
 * m - M = 5 log10(d / 10 pc).
 * @param {number} absolute Absolute magnitude.
 * @param {number} distance m
 */
export function apparentMagnitude(absolute, distance) {
  assertPositive(distance, 'distance');
  return absolute + 5 * Math.log10(distance / ABSOLUTE_DISTANCE);
}

/**
 * The distance at which a star of this absolute magnitude shows this apparent one, m.
 * @param {number} apparent
 * @param {number} absolute
 */
export function distanceFromMagnitudes(apparent, absolute) {
  return ABSOLUTE_DISTANCE * 10 ** ((apparent - absolute) / 5);
}

/**
 * F = L / (4 pi d^2).
 * @param {number} luminosity W
 * @param {number} distance m
 */
export function flux(luminosity, distance) {
  assertPositive(distance, 'distance');
  return luminosity / (4 * Math.PI * distance ** 2);
}

/** F_a / F_b of two apparent magnitudes. @param {number} a @param {number} b */
export function fluxRatio(a, b) {
  return 10 ** (-0.4 * (a - b));
}

/** L_b / L_a of two absolute magnitudes. @param {number} a @param {number} b */
export function luminosityRatio(a, b) {
  return 10 ** (-0.4 * (b - a));
}

/**
 * d_b / d_a as the two apparent magnitudes alone would give it, which holds only for stars of one
 * luminosity (equal periods): sqrt(F_a / F_b) = 10^((m_b - m_a) / 5).
 * @param {number} a
 * @param {number} b
 */
export function distanceRatioFromBrightness(a, b) {
  return 10 ** ((b - a) / 5);
}

/** The series in magnitudes at an angle of the first harmonic, about its zero point. */
const series = (/** @type {number} */ angle) =>
  LIGHT_CURVE.terms.reduce(
    (sum, { order, ratio, phase }) =>
      sum + LIGHT_CURVE.amplitude * ratio * Math.sin(order * angle + phase),
    0,
  );

const SCAN = (2 * Math.PI) / 360;
/** Maximum light is the smallest magnitude; faintest light the largest. */
const { min: brightest, max: faintest } = findExtrema(series, 0, 2 * Math.PI, SCAN);

/** What makes the mean of the flux over a period that of the mean magnitude. */
const FLUX_OFFSET = (() => {
  const samples = 720;
  let sum = 0;
  for (let i = 0; i < samples; i++) sum += 10 ** (-0.4 * series((2 * Math.PI * i) / samples));
  return 2.5 * Math.log10(sum / samples);
})();

/**
 * How far the magnitude lies from its mean at a phase of the pulsation. Phase 0 is maximum
 * light; one period is 1. The mean is that of the flux (the intensity mean).
 * @param {number} phase
 */
export function magnitudeOffset(phase) {
  return series(brightest.time + 2 * Math.PI * (phase - Math.floor(phase))) + FLUX_OFFSET;
}

const EXTENT = Object.freeze({
  brightest: brightest.value + FLUX_OFFSET,
  faintest: faintest.value + FLUX_OFFSET,
  riseFraction: ((((brightest.time - faintest.time) / (2 * Math.PI)) % 1) + 1) % 1,
});

/**
 * The offsets from the mean magnitude at maximum and at minimum light, and the share of the
 * period the star takes to rise from the minimum to the maximum.
 */
export function lightCurveExtent() {
  return EXTENT;
}

/**
 * A measured Cepheid that the page and the tests compare with the relation: RS Puppis, whose
 * distance was found from the light echoes in its nebula, independently of any period-luminosity
 * relation. P. Kervella et al., "The long-period Galactic Cepheid RS Puppis. III. A geometric
 * distance from HST polarimetric imaging of its light echoes", Astronomy & Astrophysics 572, A7
 * (2014), arXiv:1408.1697, opened 2026-12-05: distance 1910 +- 80 pc, intensity-mean magnitude
 * V = 7.119, reddening E(B-V) = 0.457 +- 0.009, ratio of total to selective extinction 3.1.
 * Its period lies a little beyond the longest of the sample of the calibration.
 */
export const CHECK_STAR = Object.freeze({
  name: 'RS Puppis',
  period: 41.5117 * SECONDS_PER_DAY,
  meanMagnitude: 7.119,
  reddening: 0.457,
  totalToSelective: 3.1,
  measuredDistance: 1910 * PARSEC,
});

/** Its distance by the relation, from its period and its magnitude freed of extinction, m. */
export function distanceOfCheckStar() {
  const { period, meanMagnitude, reddening, totalToSelective } = CHECK_STAR;
  return distanceFromMagnitudes(
    meanMagnitude - totalToSelective * reddening,
    absoluteMagnitude(period),
  );
}
