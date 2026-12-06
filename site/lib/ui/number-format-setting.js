/**
 * The visitor's choice of the number format, kept in the browser's local storage and nowhere
 * else. No page has a control for it yet. A page reads it once, at its start, and passes it on;
 * where nothing is stored or storage cannot be used, the format is the default.
 */

import { DEFAULT_NUMBER_FORMAT, NUMBER_FORMATS, numberFormatter } from '../core/format.js';

export const NUMBER_FORMAT_KEY = 'planetaria.number-format';

/** @typedef {import('../core/format.js').NumberFormat} NumberFormat */
/** @typedef {() => Pick<Storage, 'getItem' | 'setItem'> | undefined} StorageOf */

/** Reading the property alone throws where a browser forbids storage. @type {StorageOf} */
const browserStorage = () => globalThis.localStorage;

/** @param {unknown} value @returns {value is NumberFormat} */
const known = (value) => NUMBER_FORMATS.includes(/** @type {NumberFormat} */ (value));

/** @param {StorageOf} [storageOf] @returns {NumberFormat} */
export function readNumberFormat(storageOf = browserStorage) {
  try {
    const stored = storageOf()?.getItem(NUMBER_FORMAT_KEY);
    return known(stored) ? stored : DEFAULT_NUMBER_FORMAT;
  } catch {
    return DEFAULT_NUMBER_FORMAT;
  }
}

/**
 * @param {NumberFormat} format
 * @param {StorageOf} [storageOf]
 * @returns {boolean} Whether the choice was kept.
 */
export function writeNumberFormat(format, storageOf = browserStorage) {
  if (!known(format)) {
    throw new RangeError(`format must be one of ${NUMBER_FORMATS.join(', ')}, got ${format}`);
  }
  try {
    const storage = storageOf();
    if (!storage) return false;
    storage.setItem(NUMBER_FORMAT_KEY, format);
    return true;
  } catch {
    return false;
  }
}

/**
 * What a page takes at its start: the setting, to pass to the interface kit, and the formatter
 * made for it.
 * @param {StorageOf} [storageOf]
 */
export function pageNumbers(storageOf = browserStorage) {
  const numberFormat = readNumberFormat(storageOf);
  return { numberFormat, ...numberFormatter(numberFormat) };
}
