// On-demand screenshots of SIM-022 for the owner's review: at 1440 each step in its default state,
// step one with the Moon and with a cluster, step two with each rung, step three with the sliders
// moved; at 1024 and at 390 each step.
//   CAPTURE=1 npx playwright test sim022-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { RUNGS, STEPS, choose, goStep, openSim, settle } from './sim022-helpers.js';
import { setRange, tid } from './helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const SIZES = { 1440: 900, 1024: 768, 390: 844 };

/** @param {import('@playwright/test').Page} page @param {string} name @param {number} width */
async function shoot(page, name, width) {
  const path = `${DIR}${name}-${width}.png`;
  await settle(page);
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
      for (const [i, step] of STEPS.entries()) {
        await goStep(page, step);
        await shoot(page, `0${i + 1}-ladder-step-${step}`, width);
      }
      if (width !== 1440) return;
      await goStep(page, 'ladder');
      await choose(page, 'moon');
      await shoot(page, '04-ladder-step-ladder-moon', width);
      await choose(page, 'virgo');
      await shoot(page, '05-ladder-step-ladder-cluster', width);
      await goStep(page, 'rungs');
      for (const [i, rung] of RUNGS.entries()) {
        await tid(page, `rung-${rung}`).click();
        await shoot(page, `${String(6 + i).padStart(2, '0')}-ladder-step-rungs-${rung}`, width);
      }
      await goStep(page, 'errors');
      for (const [rung, value] of [
        ['cepheids', 8],
        ['supernovae', 12],
        ['redshift', 15],
      ]) {
        await setRange(tid(page, `slider-${rung}`), Math.log10(value));
      }
      await shoot(page, '11-ladder-step-errors-moved', width);
    });
  });
}
