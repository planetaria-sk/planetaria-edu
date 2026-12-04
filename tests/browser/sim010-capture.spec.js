// On-demand screenshots of SIM-010 (WORKFLOW step 3), in the order a learner meets the states.
//   CAPTURE=1 npx playwright test sim010-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { tid } from './helpers.js';
import { DAY, SPAN, AT_OPPOSITION, openSim, scrubTo, words } from './sim010-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const WIDTHS = [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
];

for (const { w, h } of WIDTHS) {
  test.describe(`capture SIM-010 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('every state', async ({ page }) => {
      mkdirSync(DIR, { recursive: true });
      const snap = async (order, state) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const path = `${DIR}${String(order).padStart(2, '0')}-e27-${state}-${w}.png`;
        await page.screenshot({ path, fullPage: true });
        expect(statSync(path).size).toBeGreaterThan(5000);
      };
      const opposition = (day, month, year) =>
        tid(page, 'opposition').selectOption({ label: words(day, month, year) });

      await page.goto('/site/index.html');
      await expect(tid(page, 'link-sim010')).not.toBeEmpty();
      await snap(1, 'home');

      await openSim(page);
      await expect(tid(page, 'label-jupiter')).toBeVisible();
      await snap(2, 'ready');
      await tid(page, 'play-toggle').click();
      await page.waitForFunction((t) => window.sim010.clock.time > t, 20 * DAY);
      await tid(page, 'play-toggle').click();
      await scrubTo(page, 30 * DAY);
      await snap(3, 'paused-before-first-station');
      await scrubTo(page, AT_OPPOSITION);
      await snap(4, 'backward-at-opposition');
      await scrubTo(page, 170 * DAY);
      await snap(5, 'after-second-station');
      await scrubTo(page, SPAN);
      await snap(6, 'finished');
      await tid(page, 'lines-switch').click();
      await snap(7, 'finished-lines-kept');
      await tid(page, 'lines-switch').click();
      await tid(page, 'labels-switch').click();
      await snap(8, 'finished-labels-off');
      await tid(page, 'labels-switch').click();

      await opposition(22, 5, 2016);
      await scrubTo(page, AT_OPPOSITION);
      await expect(tid(page, 'label-saturn')).toBeVisible();
      await snap(9, 'opposition-2016-saturn');
      await opposition(13, 10, 2020);
      await scrubTo(page, SPAN);
      await snap(10, 'opposition-2020-across-zero');

      await openSim(page, { reducedMotion: true });
      await tid(page, 'step').click();
      await snap(11, 'reduced-motion-first-step');
    });
  });
}
