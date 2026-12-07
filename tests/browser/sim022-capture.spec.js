// On-demand screenshots of SIM-022 for the owner's review: both views at 1440x900 and 1024x768,
// the ladder with each rung, the second view with two sliders moved, and 390 wide.
//   CAPTURE=1 npx playwright test sim022-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { RUNGS, goView, openSim, twoFrames } from './sim022-helpers.js';
import { setRange, tid } from './helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const SIZES = { 1440: 900, 1024: 768, 390: 844 };

/** @param {import('@playwright/test').Page} page @param {string} name @param {number} width */
async function shoot(page, name, width) {
  const path = `${DIR}${name}-${width}.png`;
  await twoFrames(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path, fullPage: width === 390 });
  expect(statSync(path).size).toBeGreaterThan(5000);
}

for (const width of [1440, 1024, 390]) {
  test.describe(`at ${width}`, () => {
    test.use({ viewport: { width, height: SIZES[width] } });

    test('the states', async ({ page }) => {
      mkdirSync(DIR, { recursive: true });
      await openSim(page, { reducedMotion: true });
      await shoot(page, 'sim022-01-ladder', width);
      await goView(page, 'where');
      await shoot(page, 'sim022-02-where', width);
      await setRange(tid(page, 'slider-cepheids'), Math.log10(8));
      await setRange(tid(page, 'slider-redshift'), Math.log10(15));
      await shoot(page, 'sim022-03-where-moved', width);
      if (width !== 1440) return;
      await goView(page, 'ladder');
      for (const [i, rung] of RUNGS.entries()) {
        await tid(page, `rung-${rung}`).click();
        await shoot(page, `sim022-1${i}-ladder-${rung}`, width);
      }
      await tid(page, 'further-switch').check();
      await tid(page, 'method-bao').click();
      await shoot(page, 'sim022-20-ladder-further', width);
    });
  });
}
