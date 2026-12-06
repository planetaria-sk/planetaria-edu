import { test, expect } from '@playwright/test';
import { VIEWPORTS, tid } from './helpers.js';
import { PRESETS, choose, openSim, state } from './sim007-helpers.js';

// Owner, 2026-12-06 (chore c10): a broken vertical axis when the means differ by much.
const SWING = 12; // px, the least drawn swing of each curve, at every preset
const BREAK_OVER = 3; // mag

for (const vp of VIEWPORTS) {
  test.describe(`SIM-007 chart with a broken axis at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('draws each curve with a swing of at least 12 px at every preset', async ({ page }) => {
      await openSim(page);
      for (const preset of PRESETS) {
        await choose(page, preset);
        const layout = await page.evaluate(() => window.sim007.chartLayout());
        for (const curve of layout.curves) {
          const ys = curve.map((p) => p.y);
          expect(
            Math.max(...ys) - Math.min(...ys),
            `${preset} at ${vp.name}`,
          ).toBeGreaterThanOrEqual(SWING);
        }
      }
    });

    test('is one band while the means are close and two bands past 3 mag, per preset', async ({
      page,
    }) => {
      await openSim(page);
      for (const preset of PRESETS) {
        await choose(page, preset);
        const s = await state(page);
        const difference = Math.abs(s.stars.a.apparentMean - s.stars.b.apparentMean);
        const layout = await page.evaluate(() => window.sim007.chartLayout());
        expect(layout.bands.length, preset).toBe(difference > BREAK_OVER ? 2 : 0);
        expect(layout.break === null, preset).toBe(difference <= BREAK_OVER);
      }
    });

    test('shows the break with the difference in magnitudes, tick labels in each band', async ({
      page,
    }) => {
      await openSim(page);
      await choose(page, 'andromeda');
      const chart = page.locator('[data-region="view-chart"]');
      const layout = await page.evaluate(() => window.sim007.chartLayout());
      const s = await state(page);
      const difference = Math.abs(s.stars.a.apparentMean - s.stars.b.apparentMean);
      await expect(chart.locator('.tick.break')).toHaveText(`rozdiel ${difference.toFixed(1)} mag`);
      // The label stands in the gap between the two bands, inside the chart.
      const canvas = await tid(page, 'chart').boundingBox();
      const label = await chart.locator('.tick.break').boundingBox();
      const [top, low] = layout.bands;
      expect(label.y - canvas.y).toBeGreaterThanOrEqual(top.bottom - 1);
      expect(label.y + label.height - canvas.y).toBeLessThanOrEqual(low.top + 1);
      // Tick labels: whole magnitudes, in each band.
      const ticks = await chart.locator('.tick.magnitude:visible').allTextContents();
      expect(ticks.length).toBe(layout.yTicks.length);
      for (const band of layout.bands) {
        const own = layout.yTicks.filter((t) => t.band === band.name).map((t) => t.magnitude);
        expect(own.length).toBeGreaterThanOrEqual(2);
        for (const m of own) expect(ticks).toContain(String(m));
      }
    });

    test('keeps the axis while playing, and the markers in their bands', async ({ page }) => {
      await openSim(page);
      await choose(page, 'v1');
      const before = await page.evaluate(() => window.sim007.chartLayout());
      await tid(page, 'scrub').focus();
      await page.keyboard.press('End');
      const after = await page.evaluate(() => window.sim007.chartLayout());
      expect(after.bands).toEqual(before.bands);
      expect(after.yTicks).toEqual(before.yTicks);
      for (const [i, band] of [
        after.bands.find((b) => b.name === 'a'),
        after.bands.find((b) => b.name === 'b'),
      ].entries()) {
        expect(after.points[i].y).toBeGreaterThanOrEqual(band.top - 1e-6);
        expect(after.points[i].y).toBeLessThanOrEqual(band.bottom + 1e-6);
      }
    });
  });
}
