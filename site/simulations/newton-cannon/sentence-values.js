// SIM-004: the values of its sentences.
import { speedOf } from '../../lib/core/cannon-state.js';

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
    'sim004.explain.speeds': { speed: formatNumber(speedOf('thirteenKm') / 1000, 0) },
  };
}
