// SIM-008: the values of its sentences.
import { PRESETS } from '../../lib/core/lens-state.js';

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
    'sim008.note.galaxy': {
      // The uncertainty of the mass and the measured radius of the ring (arXiv:1605.03938).
      uncertainty: formatNumber(12, 0),
      ring: formatNumber(2.16, 2),
      error: formatNumber(0.13, 2),
      lens: formatNumber(PRESETS.galaxy.zLens, 3),
      source: formatNumber(PRESETS.galaxy.zSource, 3),
    },
    'sim008.note.cluster': {
      lens: formatNumber(PRESETS.cluster.zLens, 2),
      source: formatNumber(PRESETS.cluster.zSource, 0),
      // The radius inside which the mass is given and its uncertainty (astro-ph/0612165), and
      // the Einstein radius another work found (arXiv:1005.0398).
      inside: formatNumber(45, 0),
      uncertainty: formatNumber(14, 0),
      einstein: formatNumber(47, 1),
      error: formatNumber(1.2, 1),
    },
  };
}
