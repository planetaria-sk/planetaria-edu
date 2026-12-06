/**
 * The single number and unit formatter (docs/standards/scientific.md, section 2, item 4).
 *
 * Two formats, a setting of the visitor, never derived from a language, a browser or a machine:
 * - a decimal point (the default) or a decimal comma, as the caller states;
 * - in both, a narrow no-break space (U+202F) as the thousands separator, in groups of three
 *   counted from the decimal mark leftward, four-digit integers included (`1 234`);
 * - digits after the decimal mark are not grouped;
 * - a proper minus sign (U+2212) for negative numbers; a value that rounds to zero shows no sign;
 * - value and unit are joined by a no-break space (U+00A0).
 *
 * The caller states the number of decimals. Rounding is half away from zero, applied to the
 * shortest round-trip decimal representation of the number (what `String(value)` gives), not
 * to its binary expansion. So 1.005 gives `1.01`, as a reader of the printed number expects,
 * although the binary double nearest to 1.005 is slightly below it (and `toFixed(2)` gives
 * `1.00`). 2.5 gives `3` and -2.5 gives `−3`.
 *
 * Invalid input is an error, never a placeholder: NaN, Infinity and -Infinity throw
 * RangeError, non-numbers throw TypeError. A quantity that is truly undefined is stated on
 * purpose by the caller (see the numeric panel's null row).
 *
 * This module does not use `Intl` or `toLocaleString`, so its output cannot depend on the locale.
 */

const SEPARATOR = ' ';
const MINUS = '−';
const UNIT_JOINER = ' ';
const MAX_DECIMALS = 20;

/** @typedef {'point' | 'comma'} NumberFormat */

/** @type {readonly NumberFormat[]} */
export const NUMBER_FORMATS = Object.freeze(['point', 'comma']);
/** @type {NumberFormat} */
export const DEFAULT_NUMBER_FORMAT = 'point';
const MARKS = Object.freeze({ point: '.', comma: ',' });

/** @param {unknown} format @returns {string} The decimal mark of the format. */
function markOf(format) {
  if (!NUMBER_FORMATS.includes(/** @type {NumberFormat} */ (format))) {
    throw new RangeError(`format must be one of ${NUMBER_FORMATS.join(', ')}, got ${format}`);
  }
  return MARKS[/** @type {NumberFormat} */ (format)];
}

/**
 * The plain decimal expansion of a non-negative finite number, from its shortest round-trip
 * representation, without exponent notation.
 * @param {number} abs
 * @returns {{ int: string, frac: string }}
 */
function expand(abs) {
  const text = String(abs);
  const m = /^(\d+)(?:\.(\d+))?e([+-]\d+)$/.exec(text);
  if (!m) {
    const [int, frac = ''] = text.split('.');
    return { int, frac };
  }
  const digits = m[1] + (m[2] ?? '');
  const pointAt = m[1].length + Number(m[3]);
  // String(number) uses exponent form only for exponents of 21 or more, or -7 or less, so the
  // decimal point lies either left of every digit (small values) or right of every digit (large).
  if (pointAt <= 0) return { int: '0', frac: '0'.repeat(-pointAt) + digits };
  return { int: digits + '0'.repeat(pointAt - digits.length), frac: '' };
}

/**
 * @param {number} value A finite number.
 * @param {number} decimals Number of digits after the decimal mark, an integer from 0 to 20.
 * @param {{ format?: NumberFormat }} [options]
 * @returns {string}
 */
export function formatNumber(value, decimals, { format = DEFAULT_NUMBER_FORMAT } = {}) {
  const mark = markOf(format);
  if (typeof value !== 'number') throw new TypeError(`value must be a number, got ${typeof value}`);
  if (!Number.isFinite(value)) throw new RangeError(`value must be finite, got ${value}`);
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > MAX_DECIMALS) {
    throw new RangeError(`decimals must be an integer from 0 to ${MAX_DECIMALS}, got ${decimals}`);
  }

  const { int, frac } = expand(Math.abs(value));
  let kept = int + frac.slice(0, decimals).padEnd(decimals, '0');
  if (frac.length > decimals && frac[decimals] >= '5') {
    kept = (BigInt(kept) + 1n).toString().padStart(decimals + 1, '0');
  }

  const intPart = kept.slice(0, kept.length - decimals);
  const fracPart = kept.slice(kept.length - decimals);
  const grouped = intPart.replace(/\B(?=(\d{3})+$)/g, SEPARATOR);
  const body = decimals > 0 ? `${grouped}${mark}${fracPart}` : grouped;
  const isZero = /^0*$/.test(kept);
  return value < 0 && !isZero ? MINUS + body : body;
}

/**
 * A number followed by its unit, joined by a no-break space. An empty or missing unit gives the
 * bare number.
 * @param {number} value
 * @param {number} decimals
 * @param {string} [unit]
 * @param {{ format?: NumberFormat }} [options]
 * @returns {string}
 */
export function formatQuantity(value, decimals, unit, options) {
  const number = formatNumber(value, decimals, options);
  return unit ? number + UNIT_JOINER + unit : number;
}

/**
 * Both functions for one setting: what a page makes once, at its start.
 * @param {NumberFormat} [format]
 */
export function numberFormatter(format = DEFAULT_NUMBER_FORMAT) {
  markOf(format);
  return Object.freeze({
    /** @param {number} value @param {number} decimals */
    formatNumber: (value, decimals) => formatNumber(value, decimals, { format }),
    /** @param {number} value @param {number} decimals @param {string} [unit] */
    formatQuantity: (value, decimals, unit) => formatQuantity(value, decimals, unit, { format }),
  });
}
