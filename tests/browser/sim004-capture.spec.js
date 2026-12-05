// On-demand screenshots of SIM-004 for the owner's review.
//   CAPTURE=1 npx playwright test sim004-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { tid } from './helpers.js';
import { choose, fireAll, openSim, scrubShare } from './sim004-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const SIZES = [
  { w: 1440, h: 900 },
  { w: 1024, h: 768 },
  { w: 390, h: 844 },
];

function shooter(page, width) {
  mkdirSync(DIR, { recursive: true });
  return async (order, state) => {
    const path = `${DIR}${order}-e15-${state}-${width}.png`;
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path, fullPage: true });
    expect(statSync(path).size).toBeGreaterThan(5000);
  };
}

for (const { w, h } of SIZES) {
  test.describe(`capture SIM-004 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('every state a learner meets', async ({ page }) => {
      const snap = shooter(page, w);
      await openSim(page);
      await snap('01', 'ready');
      await scrubShare(page, 0.6);
      await snap('02', 'car-falling');
      await scrubShare(page, 1);
      await snap('03', 'car-landed');
      let order = 4;
      for (const preset of ['plane', 'mach1', 'mach5']) {
        await choose(page, preset);
        await scrubShare(page, 1);
        await snap(String(order++).padStart(2, '0'), `${preset}-landed-with-earlier`);
      }
      await tid(page, 'clear').click();
      await choose(page, 'circular');
      await scrubShare(page, 0.7);
      await snap('07', 'circular-flying');
      await scrubShare(page, 1);
      await snap('08', 'circular-done');
      await tid(page, 'clear').click();
      await choose(page, 'tenKm');
      await snap('09', 'ten-km-ready');
      await scrubShare(page, 0.5);
      await snap('10', 'ten-km-apogee');
      await tid(page, 'clear').click();
      await choose(page, 'escape');
      await scrubShare(page, 1);
      await snap('11', 'escape-done');
      await tid(page, 'clear').click();
      await choose(page, 'thirteenKm');
      await snap('12', 'hyperbola-ready');
      await scrubShare(page, 0.5);
      await snap('13', 'hyperbola-flying');
      await scrubShare(page, 1);
      await snap('14', 'hyperbola-done');
      await fireAll(page, 'thirteenKm');
      await snap('15', 'all-shots');
      await fireAll(page, 'mach5');
      await snap('16', 'all-shots-slow-current');
      await tid(page, 'labels-switch').click();
      await snap('17', 'labels-off');
    });

    test('reduced motion', async ({ page }) => {
      const snap = shooter(page, w);
      await openSim(page, { reducedMotion: true });
      await tid(page, 'step').click();
      await tid(page, 'step').click();
      await snap('18', 'reduced-motion-step');
    });
  });
}
