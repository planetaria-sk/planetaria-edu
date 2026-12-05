// On-demand screenshots of SIM-008 for the owner's review.
//   CAPTURE=1 npx playwright test sim008-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { tid } from './helpers.js';
import { choose, openSim, place, weigh } from './sim008-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const SIZES = [
  { w: 1440, h: 900 },
  { w: 1024, h: 768 },
  { w: 390, h: 844 },
];

function shooter(page, width) {
  mkdirSync(DIR, { recursive: true });
  return async (order, state) => {
    const path = `${DIR}${order}-e21-${state}-${width}.png`;
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path, fullPage: true });
    expect(statSync(path).size).toBeGreaterThan(5000);
  };
}

for (const { w, h } of SIZES) {
  test.describe(`capture SIM-008 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('every state a learner meets', async ({ page }) => {
      const snap = shooter(page, w);
      await openSim(page);
      await snap('01', 'ready');
      await place(page, -2);
      await snap('02', 'far');
      await place(page, -0.4);
      await snap('03', 'arcs');
      await place(page, -0.15);
      await snap('04', 'edge-at-lens');
      await place(page, 0);
      await snap('05', 'ring');
      await place(page, 0.4);
      await snap('06', 'arcs-other-side');
      await place(page, 2);
      await snap('07', 'end-of-sweep');
      await place(page, -2);
      await weigh(page, 4);
      await snap('08', 'heavy-far');
      await weigh(page, 0.25);
      await snap('09', 'light-far');
      await choose(page, 'star');
      await place(page, 0.7);
      await snap('10', 'star');
      await choose(page, 'cluster');
      await place(page, 0);
      await snap('11', 'cluster-ring');
      await tid(page, 'undeflected').click();
      await tid(page, 'labels-switch').click();
      await place(page, 0.6);
      await snap('12', 'switches-off');
    });

    test('reduced motion', async ({ page }) => {
      const snap = shooter(page, w);
      await openSim(page, { reducedMotion: true });
      await tid(page, 'step').click();
      await snap('13', 'reduced-motion-step');
    });
  });
}
