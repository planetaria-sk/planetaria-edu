// On-demand screenshots of SIM-009 (WORKFLOW step 3), in the order a learner meets the states.
//   CAPTURE=1 npx playwright test sim009-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { tid } from './helpers.js';
import { DAY, SPAN, AT_OPPOSITION, openSim, openVenus, scrubTo } from './sim009-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const WIDTHS = [
  { w: 1440, h: 900 },
  { w: 1024, h: 768 },
  { w: 390, h: 844 },
];

for (const { w, h } of WIDTHS) {
  test.describe(`capture SIM-009 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('every state of both scenes', async ({ page }) => {
      mkdirSync(DIR, { recursive: true });
      const snap = async (order, state) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const path = `${DIR}${String(order).padStart(2, '0')}-e22-${state}-${w}.png`;
        await page.screenshot({ path, fullPage: true });
        expect(statSync(path).size).toBeGreaterThan(5000);
      };

      await page.goto('/site/index.html');
      await expect(tid(page, 'link-sim009')).not.toBeEmpty();
      await snap(1, 'home');

      await openSim(page);
      await snap(2, 'mars-ready');
      await tid(page, 'play-toggle').click();
      await page.waitForFunction((t) => window.sim009.clock.time > t, 20 * DAY);
      await tid(page, 'play-toggle').click();
      await scrubTo(page, 80 * DAY);
      await snap(3, 'mars-paused-before');
      await scrubTo(page, AT_OPPOSITION);
      await snap(4, 'mars-backward-at-opposition');
      await scrubTo(page, 230 * DAY);
      await snap(5, 'mars-after');
      await scrubTo(page, SPAN);
      await snap(6, 'mars-finished');
      await tid(page, 'trace-switch').click();
      await snap(7, 'mars-finished-trace');
      await tid(page, 'labels-switch').click();
      await snap(8, 'mars-labels-off');
      await tid(page, 'labels-switch').click();
      await tid(page, 'show').selectOption('geo');
      await snap(9, 'mars-geo-enlarged');
      await tid(page, 'show').selectOption('helio');
      await snap(10, 'mars-helio-enlarged');

      await openSim(page, { reducedMotion: true });
      await tid(page, 'step').click();
      await snap(11, 'mars-reduced-motion-first-step');

      await openVenus(page);
      await snap(12, 'venus-ready-far-side');
      await tid(page, 'play-toggle').click();
      await page.waitForFunction((t) => window.sim009.clock.time > t, 20 * DAY);
      await tid(page, 'play-toggle').click();
      await scrubTo(page, 120 * DAY);
      await snap(13, 'venus-paused');
      const step = async () =>
        page.evaluate(() => {
          const c = window.sim009.clock;
          return c.endTime / 584;
        });
      const day = await step();
      await scrubTo(page, 221 * day);
      await snap(14, 'venus-greatest-angle');
      await scrubTo(page, 292 * day);
      await snap(15, 'venus-near-side');
      await scrubTo(page, 584 * day);
      await snap(16, 'venus-finished');
      await scrubTo(page, 221 * day);
      await tid(page, 'labels-switch').click();
      await snap(17, 'venus-labels-off');

      await openVenus(page, { reducedMotion: true });
      await tid(page, 'step').click();
      await snap(18, 'venus-reduced-motion-first-step');
    });
  });
}
