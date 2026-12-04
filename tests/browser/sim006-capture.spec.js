// On-demand screenshots of SIM-006 for the owner's direction check (WORKFLOW step 3).
//   CAPTURE=1 npx playwright test sim006-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { tid } from './helpers.js';
import { openSim, holdAt, arrivals } from './sim006-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const WIDTHS = [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
];

function shooter(page, width) {
  mkdirSync(DIR, { recursive: true });
  return async (order, name) => {
    const path = `${DIR}${order}-e13-${name}-${width}.png`;
    await page.locator('[data-region="image"] img').evaluate((image) => image.decode());
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path, fullPage: true });
    expect(statSync(path).size).toBeGreaterThan(5000);
  };
}

for (const { w, h } of WIDTHS) {
  test.describe(`capture SIM-006 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('every state a learner meets', async ({ page }) => {
      const snap = shooter(page, w);
      const toggle = tid(page, 'play-toggle');
      await openSim(page);
      const [first, second, third, fourth, fifth] = await arrivals(page);
      await snap('01', 'ready');
      await toggle.click();
      await page.waitForFunction(() => window.sim006.clock.time > 0.15);
      await snap('02', 'running');
      await toggle.click();
      await snap('03', 'paused');
      for (const [order, name, progress] of [
        ['04', 'first-image', first + 0.027],
        ['05', 'second-image', second + 0.027],
        ['06', 'third-image', third + 0.027],
        ['07', 'fourth-image', fourth + 0.027],
        ['08', 'waiting', 0.72],
        ['09', 'fifth-image', fifth + 0.03],
        ['10', 'finished', 1],
      ]) {
        await holdAt(page, progress);
        await snap(order, name);
      }
      await tid(page, 'labels-switch').click();
      await snap('11', 'labels-off');
      await openSim(page, { reducedMotion: true });
      await snap('12', 'reduced-motion-ready');
      await tid(page, 'step').click();
      await tid(page, 'step').click();
      await snap('13', 'reduced-motion-stepped');
    });
  });
}
