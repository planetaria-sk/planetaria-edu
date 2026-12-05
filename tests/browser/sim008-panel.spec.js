import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, boxes, tid } from './helpers.js';
import { NBSP, NNBSP, PRESETS, choose, openSim, place, value, weigh } from './sim008-helpers.js';

const ROWS = ['mass', 'dl', 'ds', 'dls', 'einstein', 'offset', 'upper', 'lower', 'brightening'];

/** At the start, the source one Einstein radius below: mass, distances, radius, both images. */
const EXPECTED = {
  star: [
    `0.300${NBSP}M☉`,
    ['4.00', 'kpc'],
    ['8.00', 'kpc'],
    ['4.00', 'kpc'],
    '0.000553″',
    '0.000342″',
    '−0.000894″',
  ],
  galaxy: [
    'trillion:1.86',
    [`1${NNBSP}358`, 'Mpc'],
    [`1${NNBSP}703`, 'Mpc'],
    ['711', 'Mpc'],
    '2.16″',
    '1.33″',
    '−3.49″',
  ],
  cluster: [
    'trillion:191',
    ['626', 'Mpc'],
    [`1${NNBSP}727`, 'Mpc'],
    [`1${NNBSP}480`, 'Mpc'],
    '46.2″',
    '28.5″',
    '−74.7″',
  ],
};

for (const vp of VIEWPORTS) {
  test.describe(`SIM-008 numeric panel at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    // SIM-008.7.
    test('has the rows, and the values of every preset', async ({ page }) => {
      await openSim(page);
      await expect(page.locator('[data-row]')).toHaveCount(ROWS.length);
      await expect(page.locator('[data-row] .label')).toHaveText(
        ROWS.map((row) => SK[`sim008.panel.${row}`]),
      );
      for (const preset of PRESETS) {
        await choose(page, preset);
        const [mass, dl, ds, dls, einstein, upper, lower] = EXPECTED[preset];
        await expect(value(page, 'mass')).toHaveText(
          mass.replace(/^trillion:(.*)$/, `$1${NBSP}${SK['sim008.unit.trillion']}`),
        );
        for (const [row, [number, unit]] of Object.entries({ dl, ds, dls })) {
          await expect(value(page, row)).toHaveText(`${number}${NBSP}${unit}`);
        }
        await expect(value(page, 'einstein')).toHaveText(einstein);
        await expect(value(page, 'offset')).toHaveText('−1.00');
        await expect(value(page, 'upper')).toHaveText(upper);
        await expect(value(page, 'lower')).toHaveText(lower);
        await expect(value(page, 'brightening')).toHaveText('1.34');
      }
    });

    test('gives the ring its brightening and both its radii', async ({ page }) => {
      await openSim(page);
      await place(page, 0);
      await expect(value(page, 'offset')).toHaveText('0.00');
      await expect(value(page, 'upper')).toHaveText('2.16″');
      await expect(value(page, 'lower')).toHaveText('−2.16″');
      await expect(value(page, 'brightening')).toHaveText('13.37');
      // A heavier lens: the same source lies fewer Einstein radii away.
      await place(page, 1);
      await weigh(page, 4);
      await expect(value(page, 'offset')).toHaveText('0.50');
      await expect(page.locator('[data-row="offset"] .unit')).toHaveText('θE');
    });

    test('nothing moves or resizes in any state', async ({ page }) => {
      await openSim(page);
      const measure = async () => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const extra = await page.evaluate(() =>
          [...document.querySelectorAll('button, input, canvas')]
            .filter((e) => e.checkVisibility())
            .map((e) => e.getBoundingClientRect())
            .map((r) => [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 100) / 100)),
        );
        return { ...(await boxes(page)), extra };
      };
      const base = await measure();
      for (const preset of PRESETS) {
        await choose(page, preset);
        for (const [offset, mass] of [
          [-2, 0.25],
          [0, 1],
          [2, 4],
        ]) {
          await place(page, offset);
          await weigh(page, mass);
          expect(await measure(), `${preset} ${offset}`).toEqual(base);
        }
      }
      await tid(page, 'labels-switch').click();
      await tid(page, 'undeflected').click();
      expect(await measure(), 'switched').toEqual(base);
      await tid(page, 'scrub').press('Home');
      await tid(page, 'play-toggle').click();
      await page.waitForTimeout(200);
      expect(await measure(), 'running').toEqual(base);
    });
  });
}
