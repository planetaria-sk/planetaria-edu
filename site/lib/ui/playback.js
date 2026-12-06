/**
 * Playback controls bound to a clock: Reset, one button that is Play, Pause or Resume
 * depending on the clock state, and a scrub slider across [initial time, end time].
 *
 * The controls only call the clock and show its state; they never touch a model. The button
 * carries `data-state` (stopped, running, paused, finished) and is disabled once the clock has
 * finished, while Reset stays available.
 *
 * A page may give the scrub slider its own label, step and readout (`formatScrub`, for a date),
 * and handle seeking itself (`onSeek`) when dragging through time also changes page state.
 */

import { createLabeledSlider } from './slider.js';
import { el } from './dom.js';

/**
 * The two playback buttons alone.
 * @param {{ t: (key: string) => string }} options
 * @returns {{ element: HTMLElement, reset: HTMLButtonElement, toggle: HTMLButtonElement }}
 */
export function createPlaybackButtons({ t }) {
  const reset = /** @type {HTMLButtonElement} */ (
    el('button', { type: 'button', 'data-testid': 'reset', text: t('controls.reset') })
  );
  const toggle = /** @type {HTMLButtonElement} */ (
    el('button', { type: 'button', 'data-testid': 'play-toggle', text: t('controls.play') })
  );
  const element = el('div', { class: 'playback-buttons' }, [reset, toggle]);
  return { element, reset, toggle };
}

/**
 * @param {{
 *   clock: import('../core/clock.js').Clock,
 *   t: (key: string) => string,
 *   onReset?: () => void,
 *   scrubDecimals?: number,
 *   scrubUnitKey?: string,
 *   scrubStep?: number,
 *   scrubLabelKey?: string,
 *   formatScrub?: (time: number) => string,
 *   numberFormat?: import('../core/format.js').NumberFormat,
 *   onSeek?: (time: number) => void,
 * }} options
 */
export function createPlaybackControls({
  clock,
  t,
  onReset = () => clock.reset(),
  scrubDecimals = 2,
  scrubUnitKey,
  scrubStep,
  scrubLabelKey = 'controls.scrub',
  formatScrub,
  numberFormat,
  onSeek = (time) => clock.seek(time),
}) {
  if (!Number.isFinite(clock.endTime)) {
    throw new RangeError('playback controls need a clock with a finite end time to scrub across');
  }

  const { element: buttonRow, reset, toggle } = createPlaybackButtons({ t });
  const scrub = createLabeledSlider({
    id: 'scrub',
    testId: 'scrub',
    labelKey: scrubLabelKey,
    unitKey: scrubUnitKey,
    min: clock.initialTime,
    max: clock.endTime,
    step: scrubStep ?? (clock.endTime - clock.initialTime) / 1000,
    position: clock.time,
    decimals: scrubDecimals,
    readoutWidth: 12,
    format: formatScrub,
    numberFormat,
    onInput: (_value, position) => onSeek(position),
    t,
  });

  const element = el(
    'div',
    { class: 'playback', role: 'group', 'aria-label': t('controls.group') },
    [buttonRow, scrub.element],
  );

  const LABELS = {
    stopped: 'controls.play',
    running: 'controls.pause',
    paused: 'controls.resume',
    finished: 'controls.play',
  };

  function refresh() {
    const state = clock.finished ? 'finished' : clock.state;
    toggle.textContent = t(LABELS[state]);
    toggle.dataset.state = state;
    toggle.disabled = state === 'finished';
    scrub.setPosition(clock.time);
  }

  toggle.addEventListener('click', () => {
    if (clock.state === 'running') clock.pause();
    else if (clock.state === 'paused') clock.resume();
    else clock.play();
  });
  reset.addEventListener('click', onReset);
  clock.subscribe(refresh);
  refresh();

  return { element, refresh };
}
