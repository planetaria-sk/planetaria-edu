// On-demand screenshots of SIM-007 (WORKFLOW step 3), in the order a learner meets the states.
//   CAPTURE=1 npx playwright test sim007-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { tid } from './helpers.js';
import { DAY, choose, openSim, scrubTo, setDistance, setPeriod } from './sim007-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const SIZES = [
  { w: 1440, h: 900 },
  { w: 1024, h: 768 },
  { w: 390, h: 844 },
];

for (const { w, h } of SIZES) {
  test.describe(`capture SIM-007 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('every state', async ({ page }) => {
      mkdirSync(DIR, { recursive: true });
      const snap = async (order, state) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const path = `${DIR}${String(order).padStart(2, '0')}-e17-${state}-${w}.png`;
        await page.screenshot({ path, fullPage: true });
        expect(statSync(path).size).toBeGreaterThan(5000);
      };

      await page.goto('/site/index.html');
      await expect(tid(page, 'link-sim007')).not.toBeEmpty();
      await snap(1, 'home');

      await openSim(page);
      await snap(2, 'start');
      await scrubTo(page, 43.5 * DAY);
      await snap(3, 'after-43-days');
      await choose(page, 'equal');
      await snap(4, 'equal');
      await choose(page, 'double');
      await snap(5, 'double-distance');
      await choose(page, 'tenfold');
      await snap(6, 'tenfold-distance');
      await choose(page, 'periods');
      await snap(7, 'different-periods');
      await choose(page, 'flux');
      await tid(page, 'labels-switch').click();
      await snap(8, 'labels-off');
      await tid(page, 'labels-switch').click();
      await setPeriod(page, 'a', 2);
      await setDistance(page, 'a', 20000);
      await setPeriod(page, 'b', 60);
      await setDistance(page, 'b', 500);
      await snap(9, 'extremes');

      // The map of three places: star B in each of them, and Hubble's star V1.
      await openSim(page);
      await choose(page, 'equal');
      await snap(14, 'map-b-milky-way');
      await tid(page, 'place-b').selectOption('smc');
      await snap(15, 'map-b-smc');
      await tid(page, 'place-b').selectOption('andromeda');
      await snap(16, 'map-b-andromeda');
      await choose(page, 'v1');
      await snap(17, 'map-v1');

      await openSim(page, { reducedMotion: true });
      await scrubTo(page, 12.5 * DAY);
      await snap(10, 'reduced-motion');

      await openSim(page);
      await page.addStyleTag({
        content: ":root { --font-body: Verdana, 'DejaVu Sans', sans-serif; }",
      });
      await choose(page, 'tenfold');
      await choose(page, 'flux');
      await snap(11, 'wide-font');

      // Chore c10: the swing seen at a glance. Tenfold distance, both stars of period 10 d, at
      // their brightest light (0 d) and at their faintest (phase 0.692, 6.92 d).
      await openSim(page);
      await choose(page, 'tenfold');
      await scrubTo(page, 0);
      await snap(12, 'tenfold-brightest');
      await scrubTo(page, 6.92 * DAY);
      await snap(13, 'tenfold-faintest');
    });
  });
}
