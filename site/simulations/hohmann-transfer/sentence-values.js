// SIM-002: the values of its sentences.
import { SECONDS_PER_DAY, SIDEREAL_PERIOD } from '../../lib/physics/constants.js';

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
    'sim002.window.what': {
      // The mean time from one such arrangement of the Earth and Mars to the next, in months.
      months: formatNumber(
        1 /
          (1 / SIDEREAL_PERIOD.earth - 1 / SIDEREAL_PERIOD.mars) /
          ((365.25 / 12) * SECONDS_PER_DAY),
        0,
      ),
    },
  };
}
