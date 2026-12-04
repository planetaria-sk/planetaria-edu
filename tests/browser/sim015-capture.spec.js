// On-demand screenshots of SIM-015 for the owner's direction check (WORKFLOW step 3).
//   CAPTURE=1 npx playwright test sim015-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { tid } from './helpers.js';
import { openSim, holdAt, toMarked, clickRect } from './sim015-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const WIDTHS = [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
];

function shooter(page, width) {
  mkdirSync(DIR, { recursive: true });
  return async (order, name) => {
    const path = `${DIR}${order}-e28-${name}-${width}.png`;
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path, fullPage: true });
    expect(statSync(path).size).toBeGreaterThan(5000);
  };
}

for (const { w, h } of WIDTHS) {
  test.describe(`capture SIM-015 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('every state a learner meets', async ({ page }) => {
      const snap = shooter(page, w);
      await openSim(page);
      await snap('01', 'ready');
      await tid(page, 'find').click();
      await holdAt(page, 1.2);
      await snap('02', 'marking');
      await holdAt(page, 100);
      await snap('03', 'marked');
      await tid(page, 'save').click();
      await holdAt(page, 3.4);
      await snap('04', 'travelling');
      await holdAt(page, 100);
      await snap('05', 'filled');
      await clickRect(page, 3);
      await snap('06', 'chosen');
      await tid(page, 'labels-switch').click();
      await snap('07', 'labels-off');
      await openSim(page, { reducedMotion: true });
      await toMarked(page);
      await snap('08', 'reduced-motion-marked');
    });
  });
}
