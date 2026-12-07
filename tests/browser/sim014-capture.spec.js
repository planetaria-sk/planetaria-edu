// On-demand screenshots of SIM-014 for the owner's review, at 1440, 1024 and 390: the four steps of
// part 1, the night view with each of the five regions and the two enlarged views, and the chart.
//   CAPTURE=1 npx playwright test sim014-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { STEPS, choose, openSim } from './sim014-helpers.js';
import { tid } from './helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const REGIONS = ['bowl', 'mizar', 'pleiades', 'lyrae'];
const SIZES = { 1440: 900, 1024: 768, 390: 844 };

/** @param {import('@playwright/test').Page} page @param {string} name @param {number} width */
async function shoot(page, name, width) {
  const path = `${DIR}e26-rev4-${name}-${width}.png`;
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path, fullPage: width === 390 });
  expect(statSync(path).size).toBeGreaterThan(5000);
}

for (const width of [1440, 1024, 390]) {
  test.describe(`at ${width}`, () => {
    test.use({ viewport: { width, height: SIZES[width] } });

    test('every part', async ({ page }) => {
      mkdirSync(DIR, { recursive: true });
      await openSim(page, { reducedMotion: true });
      for (const [i, step] of STEPS.entries()) {
        await choose(page, step);
        await shoot(page, `1${i + 1}-${step}`, width);
      }
      await tid(page, 'part-night').click();
      await shoot(page, '20-night', width);
      for (const [i, id] of REGIONS.entries()) {
        await tid(page, `region-${id}`).click();
        await shoot(page, `2${i + 1}-${id}`, width);
      }
      await tid(page, 'region-mizar').click();
      await tid(page, 'level-1').click();
      await shoot(page, '26-mizar-enlarged', width);
      await tid(page, 'part-sizes').click();
      await shoot(page, '30-sizes', width);
      await tid(page, 'chart')
        .locator('..')
        .screenshot({ path: `${DIR}e26-rev4-31-chart-whole-${width}.png` });
    });
  });
}
