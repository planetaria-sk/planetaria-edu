// On-demand screenshots of SIM-012 (WORKFLOW step 3), in the order a learner meets the states.
//   CAPTURE=1 npx playwright test sim012-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { tid } from './helpers.js';
import { MEGAYEAR, openSim, scrubTo, setDark, setDistance } from './sim012-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const SIZES = [
  { w: 1440, h: 900 },
  { w: 1024, h: 768 },
  { w: 390, h: 844 },
];

for (const { w, h } of SIZES) {
  test.describe(`capture SIM-012 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('every state', async ({ page }) => {
      mkdirSync(DIR, { recursive: true });
      const snap = async (order, state) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const path = `${DIR}${String(order).padStart(2, '0')}-e24-${state}-${w}.png`;
        await page.screenshot({ path, fullPage: true });
        expect(statSync(path).size).toBeGreaterThan(5000);
      };

      await page.goto('/site/index.html');
      await expect(tid(page, 'link-sim012')).not.toBeEmpty();
      await snap(1, 'home');

      await openSim(page);
      await snap(2, 'start');
      await scrubTo(page, 400 * MEGAYEAR);
      await snap(3, 'after-400-myr');
      await setDark(page, 0);
      await snap(4, 'no-dark-matter');
      await setDark(page, 0.5);
      await snap(5, 'half');
      await setDark(page, 2);
      await snap(6, 'double');
      await setDark(page, 1);
      await setDistance(page, 3);
      await snap(7, 'inner-marker');
      await tid(page, 'labels-switch').click();
      await snap(8, 'labels-off');

      await openSim(page, { reducedMotion: true });
      await scrubTo(page, 410 * MEGAYEAR);
      await snap(9, 'reduced-motion');
    });
  });
}
