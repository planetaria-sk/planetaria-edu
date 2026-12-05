import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, boxes } from './helpers.js';
import {
  DAY,
  ROWS,
  cell,
  choose,
  openSim,
  ratio,
  scrubTo,
  setDistance,
  setPeriod,
} from './sim007-helpers.js';

/** A number as the page writes it, as a pattern. */
const figure = (value, decimals) =>
  value.toFixed(decimals).replace('-', '[−-]').replace('.', '\\.');

for (const vp of VIEWPORTS) {
  test.describe(`SIM-007 table at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('shows the values of both stars, by default (SIM-007.7)', async ({ page }) => {
      await openSim(page);
      const rows = await page
        .locator('[data-row]')
        .evaluateAll((all) => all.map((e) => e.dataset.row));
      expect(rows).toEqual(ROWS);
      const absolute = [5, 30].map((p) => -4.05 - 2.43 * (Math.log10(p) - 1));
      const distance = 10 ** ((absolute[0] - absolute[1]) / 5);
      for (const [row, a, b] of [
        ['distance', '1.00', figure(distance, 2)],
        ['period', '5.0', '30.0'],
        ['absolute-mean', figure(absolute[0], 2), figure(absolute[1], 2)],
        ['apparent-mean', figure(absolute[0] + 10, 2), figure(absolute[0] + 10, 2)],
        ['modulus', '10.00', figure(10 + 5 * Math.log10(distance), 2)],
      ]) {
        await expect(cell(page, row, 'a'), row).toHaveText(new RegExp(`^${a}$`));
        await expect(cell(page, row, 'b'), row).toHaveText(new RegExp(`^${b}$`));
      }
      await expect(ratio(page, 'luminosity')).toHaveText(
        new RegExp(`^${figure(10 ** (0.4 * (absolute[0] - absolute[1])), 2)}$`),
      );
      await expect(ratio(page, 'flux-mean')).toHaveText('1.00');
      await expect(ratio(page, 'distance')).toHaveText(new RegExp(`^${figure(distance, 2)}$`));
      await expect(ratio(page, 'brightness')).toHaveText('1.00');
    });

    test('tells the mean from the present value (SIM-007.7)', async ({ page }) => {
      await openSim(page);
      const mean = await cell(page, 'apparent-mean', 'a').textContent();
      await expect(cell(page, 'apparent-now', 'a')).not.toHaveText(mean);
      const now = await cell(page, 'apparent-now', 'a').textContent();
      await scrubTo(page, 2.5 * DAY);
      await expect(cell(page, 'apparent-now', 'a')).not.toHaveText(now);
      await expect(cell(page, 'apparent-mean', 'a')).toHaveText(mean);
    });

    test('shows the ratios of the presets (SIM-007.5, .8)', async ({ page }) => {
      await openSim(page);
      const brightness = page.locator('[data-row="ratio-brightness"] th');
      await expect(brightness).toHaveText(SK['sim007.ratio.brightnessWrong']);
      await choose(page, 'double');
      await expect(ratio(page, 'flux-mean')).toHaveText('0.250');
      await expect(ratio(page, 'distance')).toHaveText('2.00');
      await expect(ratio(page, 'brightness')).toHaveText('2.00');
      await expect(brightness).toHaveText(SK['sim007.ratio.brightnessRight']);
      await choose(page, 'tenfold');
      await expect(ratio(page, 'flux-mean')).toHaveText('0.0100');
      await expect(cell(page, 'apparent-mean', 'b')).toHaveText('10.95');
      await expect(cell(page, 'apparent-mean', 'a')).toHaveText('5.95');
      await choose(page, 'equal');
      await expect(ratio(page, 'luminosity')).toHaveText('1.00');
      await expect(ratio(page, 'distance')).toHaveText('1.00');
    });

    test('writes a large ratio to three figures too (SIM-007.7)', async ({ page }) => {
      await openSim(page);
      await setPeriod(page, 'a', 2);
      await setPeriod(page, 'b', 60);
      await setDistance(page, 'a', 20000);
      await setDistance(page, 'b', 500);
      await expect(ratio(page, 'flux-mean')).toHaveText(/^43\s?600$/);
    });

    test('moves nothing when a setting or the time changes', async ({ page }) => {
      await openSim(page);
      const measure = async () => {
        await page.evaluate(() => window.scrollTo(0, 0));
        return boxes(page);
      };
      const first = await measure();
      for (const step of [
        () => scrubTo(page, 41.3 * DAY),
        () => choose(page, 'tenfold'),
        () => setDistance(page, 'a', 500),
        () => setDistance(page, 'b', 20000),
        () => setPeriod(page, 'a', 2),
        () => setPeriod(page, 'b', 60),
        () => setDistance(page, 'a', 20000),
        () => setDistance(page, 'b', 500),
        () => choose(page, 'equal'),
        () => scrubTo(page, 120 * DAY),
      ]) {
        await step();
        expect(await measure()).toEqual(first);
      }
    });
  });
}
