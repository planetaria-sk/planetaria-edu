// On-demand screenshot capture for the owner's direction check (WORKFLOW step 3).
//   CAPTURE=1 npx playwright test
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { SK, openShowcase, setRange, tid } from './helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const WIDTHS = [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
];

for (const { w, h } of WIDTHS) {
  test.describe(`capture at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    async function shot(page, order, state) {
      mkdirSync(DIR, { recursive: true });
      const path = `${DIR}${order}-c1-${state}-${w}.png`;
      await page.screenshot({ path, fullPage: true });
      expect(statSync(path).size).toBeGreaterThan(5000);
    }

    test('the six states', async ({ page }) => {
      await openShowcase(page, { query: '?end=4' });
      await shot(page, '01', 'initial');

      await setRange(tid(page, 'rate-slider'), 1);
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.showcase.clock.time > 1.2);
      await shot(page, '02', 'running');

      await tid(page, 'play-toggle').click();
      await shot(page, '03', 'paused');

      await setRange(tid(page, 'scrub'), 4);
      await shot(page, '04', 'finished');

      await tid(page, 'reset').click();
      await page.evaluate(() => {
        const p = window.showcase.panel;
        p.setValue('time', -999999999999.999);
        p.setValue('rate', -999999999999.9);
        p.setValue('steps', -999999999999);
        p.setValue('magnitude', null);
      });
      const extreme = async () => {
        const text = (row) => page.locator(`[data-row="${row}"] .value`).textContent();
        expect(await text('time')).toBe('\u2212999\u202F999\u202F999\u202F999.999');
        expect(await text('rate')).toBe('\u2212999\u202F999\u202F999\u202F999.9');
        expect(await text('steps')).toBe('\u2212999\u202F999\u202F999\u202F999');
        expect(await text('magnitude')).toBe(SK['panel.noValue']);
      };
      await extreme();
      await shot(page, '05', 'extreme-values');

      // The extreme values of capture 05 stay in place: 05 and 06 show one state.
      // Focus is on Reset from the click above; one Tab moves it to the play button.
      await page.keyboard.press('Tab');
      await expect(tid(page, 'play-toggle')).toBeFocused();
      await extreme(); // a clock notification must not have overwritten the injected values
      await shot(page, '06', 'focus');
    });
  });
}
