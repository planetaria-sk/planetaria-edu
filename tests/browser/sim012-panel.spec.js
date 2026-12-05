import { test, expect } from '@playwright/test';
import { VIEWPORTS, boxes } from './helpers.js';
import { MEGAYEAR, openSim, scrubTo, setDark, setDistance, value } from './sim012-helpers.js';

const ROWS = ['distance', 'speed', 'speed-none', 'period', 'period-none', 'mass', 'mass-none'];

for (const vp of VIEWPORTS) {
  test.describe(`SIM-012 panel at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('shows the values of the model at 20 kpc (SIM-012.8)', async ({ page }) => {
      await openSim(page);
      const rows = await page
        .locator('[data-row]')
        .evaluateAll((all) => all.map((e) => e.dataset.row));
      expect(rows).toEqual(ROWS);
      await expect(value(page, 'distance')).toHaveText('20.0');
      await expect(value(page, 'speed')).toHaveText('148');
      await expect(value(page, 'speed-none')).toHaveText('86');
      await expect(value(page, 'period')).toHaveText('833');
      await expect(value(page, 'period-none')).toHaveText(/^1\s425$/);
      await expect(value(page, 'mass')).toHaveText('9.75');
      await expect(value(page, 'mass-none')).toHaveText('3.08');
    });

    test('moves nothing when the amount, the distance or the time changes', async ({ page }) => {
      await openSim(page);
      const measure = async () => {
        await page.evaluate(() => window.scrollTo(0, 0));
        return boxes(page);
      };
      const first = await measure();
      for (const step of [
        () => setDark(page, 0),
        () => setDark(page, 2),
        () => setDistance(page, 1),
        () => setDistance(page, 30),
        () => scrubTo(page, 2000 * MEGAYEAR),
      ]) {
        await step();
        expect(await measure()).toEqual(first);
      }
    });

    // Whatever the font, the sentence with the share keeps one height: the spacing of its letters
    // is widened step by step, so that some step puts one share on two lines and another on one.
    test('moves nothing when the sentence with the share is about to wrap', async ({ page }) => {
      await openSim(page);
      const uneven = [];
      for (let spacing = 0; spacing <= 3; spacing += 0.1) {
        const tag = await page.addStyleTag({
          content: `[data-testid="share"], .share-sizer { letter-spacing: ${spacing}px; }`,
        });
        const heights = new Set();
        for (const amount of [0, 1, 2]) {
          await setDark(page, amount);
          heights.add(
            await page.evaluate(
              () => document.querySelector('[data-region="dark"]').getBoundingClientRect().height,
            ),
          );
        }
        if (heights.size > 1) uneven.push(spacing.toFixed(1));
        await tag.evaluate((e) => e.remove());
      }
      expect(uneven).toEqual([]);
    });
  });
}
