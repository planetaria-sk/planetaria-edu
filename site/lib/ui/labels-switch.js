/**
 * The switch that shows or hides the labels of a stage (PL-4.6), the same on every simulation.
 *
 * It only marks the stage box; base.css hides the DOM label layer from that mark. Labels keep
 * their size while hidden, so they are placed as before, and no value or picture changes.
 */

import { el } from './dom.js';

/**
 * @param {{ t: (key: string) => string, stage: HTMLElement }} options `stage` is the box that
 *   holds the canvas and its labels.
 */
export function createLabelsSwitch({ t, stage }) {
  const input = /** @type {HTMLInputElement} */ (
    el('input', { type: 'checkbox', role: 'switch', 'data-testid': 'labels-switch' })
  );
  const element = el('label', { class: 'switch' }, [
    input,
    el('span', { text: t('controls.labels') }),
  ]);

  /** @param {boolean} shown */
  function set(shown) {
    input.checked = shown;
    stage.dataset.labels = shown ? 'on' : 'off';
  }

  input.addEventListener('change', () => set(input.checked));
  set(true);

  return {
    element,
    input,
    set,
    /** Labels are shown by default; a page calls this from its reset. */
    reset: () => set(true),
  };
}
