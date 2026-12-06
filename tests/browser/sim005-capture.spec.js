// On-demand screenshots of SIM-005, in the order a learner meets the states.
//   CAPTURE=1 npx playwright test sim005-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { tid } from './helpers.js';
import { openSim, scrubTo, select } from './sim005-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const SIZES = [
  { w: 1440, h: 900 },
  { w: 1024, h: 768 },
  { w: 390, h: 844 },
];

for (const { w, h } of SIZES) {
  test.describe(`capture SIM-005 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('every state', async ({ page }) => {
      mkdirSync(DIR, { recursive: true });
      const snap = async (order, name) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const path = `${DIR}${String(order).padStart(2, '0')}-e16-${name}-${w}.png`;
        await page.screenshot({ path, fullPage: true });
        expect(statSync(path).size).toBeGreaterThan(5000);
      };

      await page.goto('/site/index.html');
      await expect(tid(page, 'link-sim005')).not.toBeEmpty();
      await snap(1, 'home');

      await openSim(page);
      await snap(2, 'start');
      await scrubTo(page, 0.25);
      await snap(3, 'jupiter-ingress');
      await scrubTo(page, 0.5);
      await snap(4, 'jupiter-middle');
      await select(page, 'mars');
      await scrubTo(page, 0.5);
      await snap(5, 'mars');
      await select(page, 'saturn');
      await scrubTo(page, 0.45);
      await snap(6, 'saturn');
      await tid(page, 'rings-switch').uncheck();
      await snap(7, 'saturn-without-rings');
      await select(page, 'earth-moon');
      await snap(8, 'earth-moon-ready');
      await scrubTo(page, 0.8);
      await snap(9, 'earth-moon');
      await tid(page, 'zoom-switch').check();
      await snap(10, 'earth-moon-enlarged');
      await select(page, 'hd-209458-b');
      await scrubTo(page, 0.5);
      await snap(11, 'hot-jupiter');
      await select(page, 'gj-1214-b');
      await scrubTo(page, 0.5);
      await snap(12, 'mini-neptune');
      await select(page, 'toi-1075-b');
      await scrubTo(page, 0.5);
      await snap(13, 'rocky-super-earth');
      await select(page, 'model-moon');
      await scrubTo(page, 0.62);
      await snap(14, 'model-moon');
      await select(page, 'model-ring');
      await scrubTo(page, 0.2);
      await snap(15, 'model-ring');
      await scrubTo(page, 1);
      await snap(16, 'finished');
      await tid(page, 'labels-switch').click();
      await scrubTo(page, 0.5);
      await snap(17, 'labels-off');

      // Chore c10: the transits the owner named, at the middle of the transit, on the axis that
      // fits (the default) and on the common axis of the group.
      await openSim(page);
      const NAMED = [
        ['jupiter', 'jupiter', true],
        ['saturn-rings', 'saturn', true],
        ['saturn-bare', 'saturn', false],
        ['earth-moon', 'earth-moon', true],
        ['mars', 'mars', true],
      ];
      for (const [k, [name, system, rings]] of NAMED.entries()) {
        await select(page, system);
        if (system === 'saturn') await tid(page, 'rings-switch').setChecked(rings);
        await tid(page, 'axis-switch').uncheck();
        await scrubTo(page, 0.5);
        await snap(19 + 2 * k, `${name}-fitted`);
        await tid(page, 'axis-switch').check();
        await snap(20 + 2 * k, `${name}-common`);
      }
      await tid(page, 'axis-switch').uncheck();
      await select(page, 'earth-moon');
      await tid(page, 'zoom-switch').check();
      await scrubTo(page, 0.5);
      await snap(29, 'earth-moon-enlarged-fitted');

      // The simulated measurements, at the end of the run, for each telescope.
      await openSim(page);
      await tid(page, 'measure-switch').check();
      let order = 30;
      for (const system of ['jupiter', 'earth']) {
        await select(page, system);
        for (const telescope of ['ground', 'space']) {
          await tid(page, 'precision').selectOption(telescope);
          await scrubTo(page, 1);
          await snap(order++, `${system}-dots-${telescope}`);
        }
      }

      // The Earth with the Moon, from space: the hourly means, the Moon's step in the noise.
      await select(page, 'earth-moon');
      await tid(page, 'precision').selectOption('space');
      await scrubTo(page, 1);
      await snap(34, 'earth-moon-dots-space');

      await openSim(page, { reducedMotion: true });
      await tid(page, 'step').click();
      await tid(page, 'step').click();
      await snap(18, 'reduced-motion');
    });
  });
}
