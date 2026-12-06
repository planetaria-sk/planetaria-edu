// SIM-007: the values of its sentences.
import { BRIGHTNESS, computeState, presetParameters } from '../../lib/core/cepheid-state.js';
import {
  ABSOLUTE_DISTANCE,
  CHECK_STAR,
  LIGHT_CURVE,
  PL_CALIBRATION,
  lightCurveExtent,
} from '../../lib/physics/cepheid.js';
import { PARSEC, SECONDS_PER_DAY } from '../../lib/physics/constants.js';
import { PLACES } from '../../lib/physics/places.js';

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
    // The figures of the mapping from flux to drawn brightness (SIM-007.10).
    'sim007.sky.note': {
      floor: formatNumber(BRIGHTNESS.floor, 2),
      span: formatNumber(BRIGHTNESS.span, 2),
      half: formatNumber(BRIGHTNESS.half, 0),
      gain: formatNumber(BRIGHTNESS.gain, 2),
    },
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
    // The period of the star V1 in the Andromeda nebula (NASA, 2011), and how much fainter it is
    // than star A of the preset that shows it, to three figures.
    'sim007.explain.hubble': {
      period: formatNumber(31.4, 1),
      distance: formatNumber(PLACES.andromeda.distance / 1000, 0),
      factor: formatNumber(
        Number(computeState(presetParameters('v1')).ratios.fainterBy.toPrecision(3)),
        0,
      ),
    },
    // The uncertainty in the title of the paper on the distance of the Galactic centre.
    'sim007.source.gravity': { uncertainty: formatNumber(0.3, 1) },
    // The distances of the places of the map, as published, each with its uncertainty.
    'sim007.explain.places': {
      smc: formatNumber(PLACES.smc.distance / 1000, 2),
      smcStat: formatNumber(PLACES.smc.statistical / 1000, 2),
      smcSyst: formatNumber(PLACES.smc.systematic / 1000, 2),
      m31: formatNumber(PLACES.andromeda.distance / 1000, 0),
      m31u: formatNumber(PLACES.andromeda.uncertainty / 1000, 0),
      gc: formatNumber(PLACES.milkyWay.centre, 0),
      gcStat: formatNumber(PLACES.milkyWay.statistical, 0),
      gcSyst: formatNumber(PLACES.milkyWay.systematic, 0),
    },
  };
}
