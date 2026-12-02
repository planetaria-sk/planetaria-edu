import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, openShowcase, boxes, tid } from './helpers.js';

const SEP = ' ';
const VALUES = [
  0, 1, 999, 1234, -12345.678, 1e6, 123456789.123, 999999999999.999, -999999999999.999, 0.001,
];
const ROWS = ['time', 'rate', 'steps', 'magnitude'];

for (const vp of VIEWPORTS) {
  test.describe(`numeric panel at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('values across many orders of magnitude move and resize nothing', async ({ page }) => {
      await openShowcase(page);
      const base = await boxes(page);
      expect(Object.keys(base).length).toBeGreaterThan(20);
      for (const v of VALUES) {
        await page.evaluate(
          ([rows, value]) => rows.forEach((r) => window.showcase.panel.setValue(r, value)),
          [ROWS, v],
        );
        expect(await boxes(page), `value ${v}`).toEqual(base);
      }
    });

    test('a null row keeps the same bounding boxes as a numeric row', async ({ page }) => {
      await openShowcase(page);
      const base = await boxes(page);
      await page.evaluate(() => window.showcase.panel.setValue('magnitude', null));
      expect(await boxes(page)).toEqual(base);
      await page.evaluate(() => window.showcase.panel.setValue('magnitude', 123456.789));
      expect(await boxes(page)).toEqual(base);
    });

    test('a running clock updating the readouts moves and resizes nothing', async ({ page }) => {
      await openShowcase(page);
      const base = await boxes(page);
      await tid(page, 'play-toggle').click();
      for (let i = 0; i < 4; i++) {
        await page.waitForTimeout(150);
        expect(await boxes(page)).toEqual(base);
      }
    });
  });
}

test.describe('numeric panel content', () => {
  test('shows each value through the shared formatter, with its unit', async ({ page }) => {
    await openShowcase(page);
    await page.evaluate(() => window.showcase.panel.setValue('magnitude', 1234567.891));
    const row = page.locator('[data-row="magnitude"]');
    await expect(row.locator('.value')).toHaveText(`1${SEP}234${SEP}567.891`);
    await expect(row.locator('.unit')).toHaveText(SK['units.metre']);
    await expect(row.locator('.label')).toHaveText(SK['panel.magnitude']);
    await page.evaluate(() => window.showcase.panel.setValue('magnitude', -1234.5));
    await expect(row.locator('.value')).toHaveText(`−1${SEP}234.500`);
  });

  test('uses tabular numerals', async ({ page }) => {
    await openShowcase(page);
    const nums = await page
      .locator('[data-row] .value')
      .evaluateAll((els) => els.map((e) => getComputedStyle(e).fontVariantNumeric));
    expect(nums).toHaveLength(4);
    for (const n of nums) expect(n).toContain('tabular-nums');
  });

  test('a null row shows the localised "no value" label, never a number or a dash', async ({
    page,
  }) => {
    await openShowcase(page);
    await page.evaluate(() => window.showcase.panel.setValue('magnitude', null));
    await expect(page.locator('[data-row="magnitude"] .value')).toHaveText(SK['panel.noValue']);
    await expect(page.locator('[data-row="time"] .value')).not.toHaveText(SK['panel.noValue']);
  });

  test('the panel refuses NaN: the formatter error is not swallowed', async ({ page }) => {
    await openShowcase(page);
    const message = await page.evaluate(() => {
      try {
        window.showcase.panel.setValue('time', NaN);
        return null;
      } catch (e) {
        return e.name;
      }
    });
    expect(message).toBe('RangeError');
  });
});
