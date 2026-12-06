/**
 * Numeric panel: rows of label, value and unit in a fixed grid with tabular numerals.
 *
 * Changing a value changes no element's position or size: every row has the same fixed
 * columns, sized for the widest content the formatter can produce (see `--value-width` in
 * base.css), and the row keeps its cells whether it shows a number or no value.
 *
 * A row shows a number through the shared formatter. A quantity that is truly undefined is
 * stated on purpose by passing `null`, which shows the localised "no value" label. NaN and
 * infinities are errors, never shown (the formatter throws).
 *
 * A text row (a date, a status) holds words instead of a number, beside its label. A row that
 * lists every text it may show (`reserve`) keeps exactly the room of the longest one, at any
 * width: hidden copies lie under the value, so that changing it moves nothing either.
 */

import { formatNumber } from '../core/format.js';
import { el } from './dom.js';

/**
 * @typedef {object} PanelRow
 * @property {string} key Identifier, also the `data-row` attribute.
 * @property {string} labelKey Locale key of the row label.
 * @property {string} [unitKey] Locale key of the unit; omit for a dimensionless row.
 * @property {'number' | 'text'} [type] Number is the default.
 * @property {number} [decimals] Digits after the decimal point; required for a number row.
 * @property {string[]} [reserve] Text rows: every text the row may show.
 */

/**
 * @param {{
 *   rows: PanelRow[],
 *   t: (key: string) => string,
 *   labelledBy?: string,
 *   numberFormat?: import('../core/format.js').NumberFormat,
 * }} options
 */
export function createNumericPanel({ rows, t, labelledBy, numberFormat }) {
  /** @type {Map<string, { value: HTMLElement, unit: HTMLElement, spec: PanelRow }>} */
  const cells = new Map();
  const element = el('div', {
    class: 'numeric-panel',
    role: 'group',
    'aria-labelledby': labelledBy,
  });

  for (const spec of rows) {
    const isText = spec.type === 'text';
    const value = el('span', { class: 'value' });
    const unit = el('span', { class: 'unit', text: spec.unitKey ? t(spec.unitKey) : '' });
    const label = el('span', { class: 'label', text: t(spec.labelKey) });
    const sizers = (spec.reserve ?? []).map((text) =>
      el('span', { class: 'sizer', 'aria-hidden': 'true', text }),
    );
    element.append(
      el(
        'div',
        { class: isText ? 'row row-text' : 'row', 'data-row': spec.key },
        isText
          ? [label, el('span', { class: 'value-box' }, [value, ...sizers])]
          : [label, value, unit],
      ),
    );
    cells.set(spec.key, { value, unit, spec });
  }

  /**
   * @param {string} key
   * @param {'number' | 'text'} type
   */
  function find(key, type) {
    const cell = cells.get(key);
    if (!cell) throw new RangeError(`unknown panel row "${key}"`);
    if ((cell.spec.type ?? 'number') !== type) {
      throw new RangeError(`panel row "${key}" is not a ${type} row`);
    }
    return cell;
  }

  return {
    element,
    /**
     * @param {string} key Key of a text row.
     * @param {string} text
     */
    setText(key, text) {
      if (typeof text !== 'string') throw new RangeError(`panel row "${key}" needs a string`);
      find(key, 'text').value.textContent = text;
    },
    /**
     * @param {string} key Row key.
     * @param {number | null} number A finite number, or null for "no value".
     */
    setValue(key, number) {
      const cell = find(key, 'number');
      if (number === null) {
        cell.value.textContent = t('panel.noValue');
        cell.unit.textContent = '';
        return;
      }
      const decimals = /** @type {number} */ (cell.spec.decimals);
      cell.value.textContent = formatNumber(number, decimals, { format: numberFormat });
      cell.unit.textContent = cell.spec.unitKey ? t(cell.spec.unitKey) : '';
    },
  };
}
