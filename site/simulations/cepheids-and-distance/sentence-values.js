// SIM-007: the values of its sentences.
import {
  ABSOLUTE_DISTANCE,
  CHECK_STAR,
  LIGHT_CURVE,
  PL_CALIBRATION,
  lightCurveExtent,
} from '../../lib/physics/cepheid.js';
import { PARSEC, SECONDS_PER_DAY } from '../../lib/physics/constants.js';

/**
 * The measured values that stand in sentences of this page, written through the formatter in the
 * visitor's format. The values come from the models and constants; those typed here are cited
 * ones that no model holds. Keys are those of the locale file.
 *
 * @param {(value: number, decimals: number) => string} formatNumber
 * @returns {Record<string, Record<string, string>>}
 */
export function sentenceValues(formatNumber) {
  const { min, max } = PL_CALIBRATION.samplePeriods;
  // The periods of the stars of the calibration, days.
  const sample = {
    from: formatNumber(min / SECONDS_PER_DAY, 1),
    to: formatNumber(max / SECONDS_PER_DAY, 1),
  };
  const extent = lightCurveExtent();
  return {
    'sim007.chart.extrapolated': sample,
    'sim007.explain.law': {
      reference: formatNumber(ABSOLUTE_DISTANCE / PARSEC, 0),
      // The fifth of the distance modulus: m - M = 5 log10(d / 10 pc).
      factor: formatNumber(1 / 5, 1),
    },
    'sim007.explain.calibration': {
      zero: formatNumber(PL_CALIBRATION.zeroPoint, 2),
      zeroError: formatNumber(PL_CALIBRATION.zeroPointError, 2),
      slope: formatNumber(Math.abs(PL_CALIBRATION.slope), 2),
      slopeError: formatNumber(PL_CALIBRATION.slopeError, 2),
      metallicity: formatNumber(PL_CALIBRATION.metallicity, 2),
      scatter: formatNumber(PL_CALIBRATION.scatter, 2),
      ...sample,
      // How much brighter overtone pulsators are at one period (model page).
      overtone: formatNumber(0.4, 1),
    },
    'sim007.explain.shape': {
      period: formatNumber(LIGHT_CURVE.period / SECONDS_PER_DAY, 1),
      range: formatNumber(extent.faintest - extent.brightest, 2),
    },
    'sim007.explain.check': {
      period: formatNumber(CHECK_STAR.period / SECONDS_PER_DAY, 1),
      magnitude: formatNumber(CHECK_STAR.meanMagnitude, 2),
      extinction: formatNumber(CHECK_STAR.totalToSelective * CHECK_STAR.reddening, 2),
      measured: formatNumber(CHECK_STAR.measuredDistance / PARSEC, 0),
      // The uncertainty of that distance (Kervella et al., 2014).
      error: formatNumber(80, 0),
    },
    // The period of the star V1 in the Andromeda nebula (NASA, 2011).
    'sim007.explain.hubble': { period: formatNumber(31.4, 1) },
  };
}
