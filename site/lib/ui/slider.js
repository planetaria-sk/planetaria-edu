/**
 * Labelled slider: a native range input (so keyboard operation, Home, End and the arrow keys
 * come for free) with its label, and a readout of the current value through the shared
 * formatter, followed by the unit.
 *
 * The slider has a POSITION (what the input holds) and a VALUE (what the readout shows). They
 * are the same unless `toValue` maps one to the other, for example a logarithmic scale.
 * A `format` function replaces the number-and-unit readout, for example with a date.
 */

import { formatNumber } from '../core/format.js';
import { el } from './dom.js';

/**
 * @param {{
 *   id: string,
 *   testId?: string,
 *   labelKey: string,
 *   unitKey?: string,
 *   min: number, max: number, step: number | 'any', position: number,
 *   decimals: number,
 *   readoutWidth?: number,
 *   toValue?: (position: number) => number,
 *   format?: (value: number) => string,
 *   numberFormat?: import('../core/format.js').NumberFormat,
 *   onInput?: (value: number, position: number) => void,
 *   t: (key: string) => string,
 * }} options
 */
export function createLabeledSlider({
  id,
  testId,
  labelKey,
  unitKey,
  min,
  max,
  step,
  position,
  decimals,
  readoutWidth,
  toValue = (p) => p,
  format,
  numberFormat,
  onInput,
  t,
}) {
  const unitText = unitKey ? t(unitKey) : '';
  const input = /** @type {HTMLInputElement} */ (
    el('input', {
      type: 'range',
      id,
      min: String(min),
      max: String(max),
      step: String(step),
      value: String(position),
      'data-testid': testId,
    })
  );
  const value = el('span', { class: 'value' });
  const unit = el('span', { class: 'unit', text: unitText });
  const readout = el(
    'span',
    { class: 'slider-readout', 'data-testid': testId && `${testId}-readout` },
    // A no-break space joins value and unit (scientific.md section 2, item 3).
    format ? [value] : [value, '\u00A0', unit],
  );
  if (readoutWidth) readout.style.setProperty('--readout-width', `${readoutWidth}ch`);

  const element = el('div', { class: 'slider' }, [
    el('div', { class: 'slider-head' }, [el('label', { for: id, text: t(labelKey) }), readout]),
    input,
  ]);

  /** @param {number} [at] The exact position, when the input has rounded it to a step. */
  function refresh(at = Number(input.value)) {
    const shown = toValue(at);
    const text = format ? format(shown) : formatNumber(shown, decimals, { format: numberFormat });
    // Written only when it differs, so that a readout that is a live region repeats nothing.
    if (value.textContent !== text) value.textContent = text;
    input.setAttribute('aria-valuetext', unitText && !format ? `${text} ${unitText}` : text);
  }

  input.addEventListener('input', () => {
    refresh();
    onInput?.(toValue(Number(input.value)), Number(input.value));
  });
  refresh();

  return {
    element,
    input,
    /**
     * Moves the slider without calling `onInput` (the caller already knows).
     * @param {number} p
     */
    setPosition(p) {
      input.value = String(p);
      refresh(p);
    },
    get position() {
      return Number(input.value);
    },
  };
}
