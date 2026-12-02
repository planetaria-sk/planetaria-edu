import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createClock } from '../../../site/lib/core/clock.js';
import { createPlaybackControls } from '../../../site/lib/ui/playback.js';
import { byClass, fakeDocument } from '../_helpers/fakeDom.js';

beforeEach(() => vi.stubGlobal('document', fakeDocument));
afterEach(() => vi.unstubAllGlobals());

function make(options = {}) {
  const clock = createClock({ endTime: 100 });
  const controls = createPlaybackControls({ clock, t: (k) => k, ...options });
  const [input] = controls.element.all((e) => e.getAttribute('type') === 'range');
  const [label] = controls.element.all((e) => e.tagName === 'LABEL');
  const drag = (to) => {
    input.value = String(to);
    input.dispatch('input');
  };
  return { clock, controls, input, label, drag };
}

describe('playback: onSeek (E1.1 kit addition)', () => {
  it('hands the dragged time to the page and leaves the clock to it', () => {
    const onSeek = vi.fn();
    const { clock, drag } = make({ onSeek });
    drag(40);
    expect(onSeek).toHaveBeenCalledWith(40);
    expect(clock.time).toBe(0);
  });

  it('seeks the clock itself when the page gives none', () => {
    const { clock, drag } = make();
    drag(40);
    expect(clock.time).toBe(40);
  });
});

describe('playback: scrub options', () => {
  it('uses the given step and formatter', () => {
    const { clock, controls, input } = make({ scrubStep: 5, formatScrub: (t) => `at ${t}` });
    expect(input.getAttribute('step')).toBe('5');
    clock.seek(12);
    expect(byClass(controls.element, 'value')[0].textContent).toBe('at 12');
  });

  it('labels the scrub with the shared string unless the page names its own', () => {
    expect(make().label.textContent).toBe('controls.scrub');
    expect(make({ scrubLabelKey: 'page.scrub' }).label.textContent).toBe('page.scrub');
  });
});
