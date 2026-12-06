import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createClock } from '../../../site/lib/core/clock.js';
import { createNumericPanel } from '../../../site/lib/ui/panel.js';
import { createPlaybackControls } from '../../../site/lib/ui/playback.js';
import { createLabeledSlider } from '../../../site/lib/ui/slider.js';
import { byClass, fakeDocument } from '../_helpers/fakeDom.js';

// Chore c9: the interface kit writes its numbers in the format it is handed.
beforeEach(() => vi.stubGlobal('document', fakeDocument));
afterEach(() => vi.unstubAllGlobals());
const t = (key) => key;

describe('kit: the number format it is handed', () => {
  it.each([
    [undefined, '2.50'],
    ['point', '2.50'],
    ['comma', '2,50'],
  ])('panel, %s', (numberFormat, shown) => {
    const panel = createNumericPanel({
      rows: [{ key: 'a', labelKey: 'label', decimals: 2 }],
      t,
      numberFormat,
    });
    panel.setValue('a', 2.5);
    expect(byClass(panel.element, 'value')[0].textContent).toBe(shown);
  });

  it.each([
    [undefined, '3.0'],
    ['comma', '3,0'],
  ])('slider, %s: the readout and the spoken value', (numberFormat, shown) => {
    const slider = createLabeledSlider({
      id: 's',
      labelKey: 'label',
      unitKey: 'unit',
      min: 0,
      max: 10,
      step: 1,
      position: 3,
      decimals: 1,
      t,
      numberFormat,
    });
    expect(byClass(slider.element, 'value')[0].textContent).toBe(shown);
    expect(slider.input.getAttribute('aria-valuetext')).toBe(`${shown} unit`);
  });

  it.each([
    [undefined, '0.00'],
    ['comma', '0,00'],
  ])('the time slider of the playback controls, %s', (numberFormat, shown) => {
    const clock = createClock({ endTime: 10 });
    const controls = createPlaybackControls({ clock, t, numberFormat });
    expect(byClass(controls.element, 'value')[0].textContent).toBe(shown);
  });
});
