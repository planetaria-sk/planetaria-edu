// SIM-011: the values of its sentences.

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
    // The largest differences of the offsets from JPL Horizons, radii of Jupiter (model page).
    'sim011.explain.accuracy': { most: formatNumber(0.5, 1), early: formatNumber(0.2, 1) },
  };
}
