import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, boxes, tid } from './helpers.js';
import {
  INSTRUMENTS,
  NBSP,
  NNBSP,
  STARS,
  choose,
  measureWith,
  openSim,
  run,
  value,
} from './sim013-helpers.js';

const ROWS = ['distance', 'years', 'parallax', 'shift', 'smallest', 'limit', 'verdict'];

/** Distance, light years, parallax and shift of each preset (docs/models/stellar-parallax.md). */
const EXPECTED = {
  proxima: ['1.30', '4.25', '0.768', '1.54'],
  cyg61: ['3.50', '11.4', '0.286', '0.572'],
  vega: ['7.76', '25.3', '0.129', '0.258'],
  delCep: ['281', '917', '0.00356', '0.00711'],
  rsPup: [`1${NNBSP}760`, `5${NNBSP}730`, '0.000569', '0.00114'],
};
// To two figures: the precisions they rest on are published to no more. The smallest parallax in
// arcseconds, as the parallax of the star, so that the two compare at a glance.
const LIMITS = {
  ground: ['0.011', '88', '290'],
  hipparcos: ['0.0097', '100', '340'],
  hubble: ['0.00045', `2${NNBSP}200`, `7${NNBSP}200`],
  gaia: ['0.00030', `3${NNBSP}300`, `11${NNBSP}000`],
};

for (const vp of VIEWPORTS) {
  test.describe(`SIM-013 numeric panel at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    // SIM-013.10 and .14.
    test('has the rows, and the values of every star and instrument', async ({ page }) => {
      await openSim(page);
      await expect(page.locator('[data-row]')).toHaveCount(ROWS.length);
      await expect(page.locator('[data-row] .label')).toHaveText(
        ROWS.map((row) => SK[`sim013.panel.${row}`]),
      );
      const ly = SK['sim013.unit.ly'];
      for (const star of STARS) {
        await choose(page, star);
        const [pc, years, p, shift] = EXPECTED[star];
        await expect(value(page, 'distance')).toHaveText(`${pc}${NBSP}pc`);
        await expect(value(page, 'years')).toHaveText(`${years}${NBSP}${ly}`);
        await expect(value(page, 'parallax')).toHaveText(`${p}″`);
        await expect(value(page, 'shift')).toHaveText(`${shift}″`);
      }
      for (const instrument of INSTRUMENTS) {
        await measureWith(page, instrument);
        const [arcsec, pc, years] = LIMITS[instrument];
        await expect(value(page, 'smallest')).toHaveText(`${arcsec}″`);
        await expect(value(page, 'limit')).toHaveText(`${pc}${NBSP}pc (${years}${NBSP}${ly})`);
      }
    });

    test('nothing moves or resizes in any state', async ({ page }) => {
      await openSim(page);
      const measure = async () => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const extra = await page.evaluate(() =>
          [...document.querySelectorAll('button, input, canvas, a')]
            .filter((e) => e.checkVisibility())
            .map((e) => e.getBoundingClientRect())
            .map((r) => [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 100) / 100)),
        );
        return { ...(await boxes(page)), extra };
      };
      const base = await measure();
      for (const star of STARS) {
        await choose(page, star);
        for (const instrument of INSTRUMENTS) {
          await measureWith(page, instrument);
          expect(await measure(), `${star} ${instrument}`).toEqual(base);
        }
      }
      // A distance of the learner's own: the link to the catalogue goes, nothing else moves.
      await run(page, 'setDistance', 10000);
      await run(page, 'setLatitude', Math.PI / 2);
      await run(page, 'setTime', 12);
      await run(page, 'setSecond', true);
      await run(page, 'setMarks', true);
      await run(page, 'setAllLimits', true);
      expect(await measure(), 'own').toEqual(base);
      await tid(page, 'labels-switch').click();
      await tid(page, 'reset').click();
      expect(await measure(), 'reset').toEqual(base);
      await tid(page, 'play-toggle').click();
      await page.waitForTimeout(200);
      expect(await measure(), 'running').toEqual(base);
    });
  });
}
