// On-demand screenshots of SIM-011 (WORKFLOW step 3), in the order a learner meets the states.
//   CAPTURE=1 npx playwright test sim011-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { tid } from './helpers.js';
import { DAY, openSim, scrubTo, chooseDate } from './sim011-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const SIZES = [
  { w: 1440, h: 900 },
  { w: 1024, h: 768 },
  { w: 390, h: 844 },
];

for (const { w, h } of SIZES) {
  test.describe(`capture SIM-011 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('every state', async ({ page }) => {
      mkdirSync(DIR, { recursive: true });
      const snap = async (order, state) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const path = `${DIR}${String(order).padStart(2, '0')}-e23-${state}-${w}.png`;
        await page.screenshot({ path, fullPage: true });
        expect(statSync(path).size).toBeGreaterThan(5000);
      };

      await page.goto('/site/index.html');
      await expect(tid(page, 'link-sim011')).not.toBeEmpty();
      await snap(1, 'home');

      await openSim(page);
      await snap(2, 'first-night');
      await tid(page, 'play-toggle').click();
      await page.waitForFunction((t) => window.sim011.clock.time > t, DAY / 4);
      await tid(page, 'play-toggle').click();
      await scrubTo(page, 2.6 * DAY);
      await snap(3, 'paused-between-nights');
      await scrubTo(page, 0);
      for (let i = 0; i < 8; i++) await tid(page, 'next-night').click();
      await snap(4, 'nine-nights');
      await tid(page, 'names-switch').click();
      await snap(5, 'nine-nights-named');
      await tid(page, 'labels-switch').click();
      await snap(6, 'labels-off');
      await tid(page, 'labels-switch').click();

      await chooseDate(page, 10, 3, 2012);
      await snap(7, '2012-io-in-front');
      await chooseDate(page, 10, 1, 2026);
      await snap(8, '2026-ganymede-behind');
      for (let i = 0; i < 6; i++) await tid(page, 'next-night').click();
      await snap(9, '2026-a-week');

      await openSim(page, { reducedMotion: true });
      await tid(page, 'next-night').click();
      await snap(10, 'reduced-motion');
    });
  });
}
