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
    const path = `${DIR}${order}-c8-${state}-${width}.png`;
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
      // Each slow shot alone, then Mach 10 in flight and with its flat-Earth mark.
      let order = 3;
      for (const preset of ['car', 'plane', 'mach3', 'mach10']) {
        await tid(page, 'clear').click();
        await choose(page, preset);
        if (preset === 'mach10') {
          await scrubShare(page, 0.7);
          await snap(String(order++).padStart(2, '0'), 'mach10-falling');
        }
        await scrubShare(page, 1);
        await snap(String(order++).padStart(2, '0'), `${preset}-landed-alone`);
      }
      await fireAll(page, 'mach10');
      await tid(page, 'clear').click();
      for (const preset of ['car', 'plane', 'mach3', 'mach10']) {
        await choose(page, preset);
        await scrubShare(page, 1);
      }
      await snap('08', 'slow-shots-together');
      await tid(page, 'clear').click();
      await choose(page, 'circular');
      await scrubShare(page, 0.7);
      await snap('09', 'circular-flying');
      await scrubShare(page, 1);
      await snap('10', 'circular-done');
      await tid(page, 'clear').click();
      await choose(page, 'tenKm');
      await snap('11', 'ten-km-ready');
      await scrubShare(page, 0.5);
      await snap('12', 'ten-km-apogee');
      await tid(page, 'clear').click();
      await choose(page, 'escape');
      await scrubShare(page, 1);
      await snap('13', 'escape-done');
      await tid(page, 'clear').click();
      await choose(page, 'thirteenKm');
      await snap('14', 'hyperbola-ready');
      await scrubShare(page, 0.5);
      await snap('15', 'hyperbola-flying');
      await scrubShare(page, 1);
      await snap('16', 'hyperbola-done');
      await fireAll(page, 'thirteenKm');
      await snap('17', 'all-shots');
      await fireAll(page, 'mach10');
      await snap('18', 'all-shots-mach10-current');
      await tid(page, 'labels-switch').click();
      await snap('19', 'labels-off');
    });

    test('reduced motion', async ({ page }) => {
      const snap = shooter(page, w);
      await openSim(page, { reducedMotion: true });
      await tid(page, 'step').click();
      await tid(page, 'step').click();
      await snap('20', 'reduced-motion-step');
    });
  });
}
