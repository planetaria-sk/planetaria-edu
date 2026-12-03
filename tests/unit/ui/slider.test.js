import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createLabeledSlider } from '../../../site/lib/ui/slider.js';
import { byClass, fakeDocument } from '../_helpers/fakeDom.js';

beforeEach(() => vi.stubGlobal('document', fakeDocument));
afterEach(() => vi.unstubAllGlobals());

const make = (options = {}) =>
  createLabeledSlider({
    id: 's',
    labelKey: 'label',
    unitKey: 'unit',
    min: 0,
    max: 10,
    step: 1,
    position: 3,
    decimals: 1,
    t: (k) => k,
    ...options,
  });

describe('slider: format option (E1.1 kit addition)', () => {
  const format = (value) => `day ${value}`;

  it('replaces the number-and-unit readout and the spoken value', () => {
    const slider = make({ format });
    const [readout] = byClass(slider.element, 'slider-readout');
    expect(readout.textContent).toBe('day 3');
    expect(slider.input.getAttribute('aria-valuetext')).toBe('day 3');
  });

  it('shows the exact position it is given, even where the input would round it', () => {
    const slider = make({ format });
    slider.setPosition(4.75);
    expect(byClass(slider.element, 'value')[0].textContent).toBe('day 4.75');
  });

  it('formats what the learner drags to', () => {
    const slider = make({ format });
    slider.input.value = '7';
    slider.input.dispatch('input');
    expect(byClass(slider.element, 'value')[0].textContent).toBe('day 7');
  });

  it('without it, keeps the shared number format and the unit', () => {
    const slider = make();
    expect(byClass(slider.element, 'slider-readout')[0].textContent).toBe('3.0 unit');
    expect(slider.input.getAttribute('aria-valuetext')).toBe('3.0 unit');
  });
});
