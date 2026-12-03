import { test, expect } from '@playwright/test';
import { openShowcase, setRange } from './helpers.js';

// The shared-kit changes of E1.1, exercised on their own (approved at STOP 1).
test.describe('numeric panel: text rows', () => {
  test('hold text in a reserved space and refuse the wrong kind of value', async ({ page }) => {
    await openShowcase(page);
    const result = await page.evaluate(async () => {
      const { createNumericPanel } = await import('/site/lib/ui/panel.js');
      const panel = createNumericPanel({
        t: (k) => k,
        rows: [
          {
            key: 'word',
            labelKey: 'label',
            type: 'text',
            reserve: ['x', 'a status of about forty characters long'],
          },
          { key: 'number', labelKey: 'label', decimals: 1 },
        ],
      });
      panel.element.id = 'extra';
      document.body.append(panel.element);
      const height = () => panel.element.getBoundingClientRect().height;
      const empty = height();
      panel.setText('word', 'x');
      const short = height();
      panel.setText('word', 'a status of about forty characters long');
      const long = height();
      const error = (fn) => {
        try {
          fn();
          return null;
        } catch (e) {
          return e.name;
        }
      };
      return {
        empty,
        short,
        long,
        text: panel.element.querySelector('[data-row="word"] .value').textContent,
        wrong: [
          error(() => panel.setValue('word', 1)),
          error(() => panel.setText('number', 'x')),
          error(() => panel.setText('missing', 'x')),
        ],
      };
    });
    expect(result.short).toBe(result.empty);
    expect(result.long).toBe(result.empty);
    expect(result.text).toBe('a status of about forty characters long');
    expect(result.wrong).toEqual(['RangeError', 'RangeError', 'RangeError']);
  });
});

test.describe('playback controls: scrub options', () => {
  test('custom step, readout formatter and seek handler', async ({ page }) => {
    await openShowcase(page);
    await page.evaluate(async () => {
      const { createClock } = await import('/site/lib/core/clock.js');
      const { createPlaybackControls } = await import('/site/lib/ui/playback.js');
      const clock = createClock({ endTime: 100 });
      window.seeks = [];
      const controls = createPlaybackControls({
        clock,
        t: (k) => k,
        scrubStep: 10,
        formatScrub: (time) => `day ${time / 10}`,
        onSeek: (time) => {
          window.seeks.push(time);
          clock.seek(time);
        },
      });
      controls.element.id = 'extra';
      document.body.append(controls.element);
    });
    const scrub = page.locator('#extra input[type="range"]');
    await expect(scrub).toHaveAttribute('step', '10');
    await setRange(scrub, 40);
    expect(await page.evaluate(() => window.seeks)).toEqual([40]);
    await expect(page.locator('#extra .slider-readout')).toHaveText(/day 4/);
    await expect(scrub).toHaveAttribute('aria-valuetext', 'day 4');
  });
});
