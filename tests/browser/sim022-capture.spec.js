// On-demand screenshots of SIM-022 for the owner's review: the default state, three other
// objects, each rung chosen, and the sliders moved with the enlarged view, at 1440; one state at
// 1024 and one at 390.
//   CAPTURE=1 npx playwright test sim022-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { RUNGS, choose, openSim, settle } from './sim022-helpers.js';
import { setRange, tid } from './helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const SIZES = { 1440: 900, 1024: 768, 390: 844 };

/** @param {import('@playwright/test').Page} page @param {string} name @param {number} width */
async function shoot(page, name, width) {
  const path = `${DIR}${name}-${width}.png`;
  await settle(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path, fullPage: true });
  expect(statSync(path).size).toBeGreaterThan(5000);
}

for (const width of [1440, 1024, 390]) {
  test.describe(`at ${width}`, () => {
    test.use({ viewport: { width, height: SIZES[width] } });

    test('the states', async ({ page }) => {
      mkdirSync(DIR, { recursive: true });
      await openSim(page, { reducedMotion: true });
      await shoot(page, '01-ladder-default', width);
      if (width !== 1440) return;
      let n = 2;
      const two = (i) => String(i).padStart(2, '0');
      for (const object of ['moon', 'pleiades', 'coma']) {
        await choose(page, object);
        await shoot(page, `${two(n++)}-ladder-${object}`, width);
      }
      await choose(page, 'virgo');
      for (const rung of RUNGS) {
        await tid(page, `rung-${rung}`).click();
        await shoot(page, `${two(n++)}-ladder-rung-${rung}`, width);
      }
      for (const [rung, value] of [
        ['cepheids', 8],
        ['supernovae', 12],
        ['redshift', 15],
      ]) {
        await setRange(tid(page, `slider-${rung}`), Math.log10(value));
      }
      await shoot(page, `${two(n)}-ladder-sliders-moved`, width);
    });
  });
}
