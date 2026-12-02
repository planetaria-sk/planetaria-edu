/**
 * Playback controls bound to a clock: Reset, one button that is Play, Pause or Resume
 * depending on the clock state, and a scrub slider across [initial time, end time].
 *
 * The controls only call the clock and show its state; they never touch a model. The button
 * carries `data-state` (stopped, running, paused, finished) and is disabled once the clock has
 * finished, while Reset stays available.
 */

import { createLabeledSlider } from './slider.js';
import { el } from './dom.js';

/**
 * @param {{
 *   clock: import('../core/clock.js').Clock,
 *   t: (key: string) => string,
 *   onReset?: () => void,
 *   scrubDecimals?: number,
 *   scrubUnitKey?: string,
 * }} options
 */
export function createPlaybackControls({
  clock,
  t,
  onReset = () => clock.reset(),
  scrubDecimals = 2,
  scrubUnitKey,
}) {
  if (!Number.isFinite(clock.endTime)) {
    throw new RangeError('playback controls need a clock with a finite end time to scrub across');
  }

  const reset = el('button', { type: 'button', 'data-testid': 'reset', text: t('controls.reset') });
  const toggle = /** @type {HTMLButtonElement} */ (
    el('button', { type: 'button', 'data-testid': 'play-toggle' })
  );
  const scrub = createLabeledSlider({
    id: 'scrub',
    testId: 'scrub',
    labelKey: 'controls.scrub',
    unitKey: scrubUnitKey,
    min: clock.initialTime,
    max: clock.endTime,
    step: (clock.endTime - clock.initialTime) / 1000,
    position: clock.time,
    decimals: scrubDecimals,
    readoutWidth: 12,
    onInput: (_value, position) => clock.seek(position),
    t,
  });

  const element = el(
    'div',
    { class: 'playback', role: 'group', 'aria-label': t('controls.group') },
    [el('div', { class: 'playback-buttons' }, [reset, toggle]), scrub.element],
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
    if (scrub.position !== clock.time) scrub.setPosition(clock.time);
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
