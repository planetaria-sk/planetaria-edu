// On-demand screenshots of SIM-013 for the owner's review.
//   CAPTURE=1 npx playwright test sim013-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { tid } from './helpers.js';
import { INSTRUMENTS, choose, measureWith, openSim, run } from './sim013-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const SIZES = [
  { w: 1440, h: 900 },
  { w: 1024, h: 768 },
  { w: 390, h: 844 },
];

function shooter(page, width) {
  mkdirSync(DIR, { recursive: true });
  return async (order, state) => {
    const path = `${DIR}${order}-e26-${state}-${width}.png`;
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path, fullPage: true });
    expect(statSync(path).size).toBeGreaterThan(5000);
  };
}

for (const { w, h } of SIZES) {
  test.describe(`capture SIM-013 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('every state a learner meets', async ({ page }) => {
      const snap = shooter(page, w);
      await openSim(page);
      await snap('01', 'ready');
      await run(page, 'setTime', 9);
      await snap('02', 'half-year-later');
      await run(page, 'setMarks', true);
      await run(page, 'setTime', 1);
      await snap('03', 'six-month-marks');
      await run(page, 'setMarks', false);
      await run(page, 'setSecond', true);
      await snap('04', 'second-star');
      await run(page, 'setSecond', false);
      await run(page, 'setLatitude', 0);
      await snap('05', 'line');
      await run(page, 'setLatitude', Math.PI / 2);
      await snap('06', 'circle');
      await run(page, 'setTime', 3);
      // One distance that only some can measure, under each instrument.
      await choose(page, 'delCep');
      for (const [index, instrument] of INSTRUMENTS.entries()) {
        await measureWith(page, instrument);
        await snap(String(7 + index).padStart(2, '0'), `delcep-${instrument}`);
      }
      // The long-period Cepheid under each instrument, and two far stars with their discs.
      await choose(page, 'rsPup');
      for (const [index, instrument] of INSTRUMENTS.entries()) {
        await measureWith(page, instrument);
        await snap(String(17 + index), `rspup-${instrument}`);
      }
      await run(page, 'setDistance', 10000);
      await run(page, 'setSecondDistance', 5000);
      await run(page, 'setSecond', true);
      await run(page, 'setMarks', true);
      await measureWith(page, 'ground');
      await snap('21', 'two-large-discs');
      await run(page, 'setSecond', false);
      await run(page, 'setMarks', false);
      await tid(page, 'all-limits').click();
      await choose(page, 'rsPup');
      await measureWith(page, 'ground');
      await snap('11', 'rspup-ground-all-limits');
      await measureWith(page, 'gaia');
      await snap('12', 'rspup-gaia');
      await choose(page, 'cyg61');
      await snap('13', '61cyg');
      await choose(page, 'vega');
      await snap('14', 'vega');
      await run(page, 'setDistance', 10000);
      await measureWith(page, 'ground');
      await snap('15', 'farthest-ground');
    });

    test('reduced motion', async ({ page }) => {
      const snap = shooter(page, w);
      await openSim(page, { reducedMotion: true });
      await tid(page, 'step').click();
      await snap('16', 'reduced-motion-step');
    });
  });
}
