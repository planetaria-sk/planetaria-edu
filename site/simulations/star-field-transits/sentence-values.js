// SIM-016: the values of its sentences.
import { DAYS_PER_SECOND, DURATION } from '../../lib/core/star-field-state.js';
import { VALUES } from './facts.js';

/**
 * The measured values that stand in sentences of this page, written through the formatter in the
 * visitor's format. The values come from the models and constants; those typed here are cited
 * ones that no model holds. Keys are those of the locale file.
 *
 * @param {(value: number, decimals: number) => string} formatNumber
 * @returns {Record<string, Record<string, string>>}
 */
export function sentenceValues(formatNumber) {
  const sector = formatNumber(VALUES.sectorDays, 0);
  return {
    'sim016.depth': { percent: formatNumber(VALUES.depthPercent, 0) },
    'sim016.timescale': { days: formatNumber(DAYS_PER_SECOND, 0) },
    'sim016.facts.field': {
      width: formatNumber(VALUES.stripWidth, 0),
      height: formatNumber(VALUES.stripHeight, 0),
      sector,
    },
    'sim016.facts.run': { run: formatNumber(DURATION, 0), sector },
    'sim016.image.caption': { minutes: formatNumber(VALUES.imageMinutes, 0) },
  };
}
