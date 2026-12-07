// SIM-022: the measured values that stand in sentences of the page, written through the formatter
// in the visitor's format. All come from the data of the page. Keys are those of the locale file.
import { PARSEC } from '../../lib/physics/constants.js';
import { PARALLAX_MARKS, REDSHIFTS } from '../../lib/physics/ladder-data.js';

/** A positive number to two significant figures, in the given format. */
const two = (
  /** @type {(value: number, decimals: number) => string} */ formatNumber,
  /** @type {number} */ value,
) => {
  const rounded = Number(value.toPrecision(2));
  return formatNumber(rounded, Math.max(0, 1 - Math.floor(Math.log10(rounded))));
};

/**
 * @param {(value: number, decimals: number) => string} formatNumber
 * @returns {Record<string, Record<string, string>>}
 */
export function sentenceValues(formatNumber) {
  /** @param {string} id @param {number} unit m */
  const mark = (id, unit) =>
    two(
      formatNumber,
      /** @type {number} */ (PARALLAX_MARKS.find((one) => one.id === id)?.distance) / unit,
    );
  return {
    'sim022.marks': {
      ground: mark('ground', PARSEC),
      hipparcos: mark('hipparcos', PARSEC),
      hubble: mark('hubble', 1e3 * PARSEC),
      gaia: mark('gaia', 1e3 * PARSEC),
    },
    // The redshift of the farthest galaxy, from its spectrum (Carniani et al. 2024).
    'sim022.explain.far': { z: formatNumber(REDSHIFTS.farthest, 2) },
  };
}
