// SIM-010: the values of its sentences.
import { LINE_STEP_DAYS } from '../../lib/core/retrograde-state.js';
import { LATITUDE_STRETCH } from '../../lib/render/retrograde-sky-scene.js';

/**
 * The measured values that stand in sentences of this page, written through the formatter in the
 * visitor's format. The values come from the models and constants; those typed here are cited
 * ones that no model holds. Keys are those of the locale file.
 *
 * @param {(value: number, decimals: number) => string} formatNumber
 * @returns {Record<string, Record<string, string>>}
 */
export function sentenceValues(formatNumber) {
  return {
    'sim010.skyScale': { factor: formatNumber(LATITUDE_STRETCH, 0) },
    // The largest differences from JPL Horizons, degrees (model page).
    'sim010.accuracy': {
      mars: formatNumber(0.07, 2),
      jupiter: formatNumber(0.2, 1),
      saturn: formatNumber(0.25, 2),
    },
    'sim010.lines': { days: formatNumber(LINE_STEP_DAYS, 0) },
  };
}
