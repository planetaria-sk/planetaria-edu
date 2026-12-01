import { test, expect } from '@playwright/test';
import { VIEWPORTS, openShowcase, watch, tid } from './helpers.js';

const REGIONS = ['title', 'kind', 'stage', 'scale', 'playback', 'panel', 'sliders'];

for (const vp of VIEWPORTS) {
  test.describe(`showcase at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('loads with no console errors, warnings, page errors or failed requests', async ({
      page,
    }) => {
      const problems = watch(page);
      await openShowcase(page);
      await tid(page, 'play-toggle').click();
      await page.waitForTimeout(300);
      expect(problems).toEqual([]);
    });

    test('has no horizontal scrolling', async ({ page }) => {
      await openShowcase(page);
      const { sw, cw } = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
      }));
      expect(sw).toBeLessThanOrEqual(cw);
    });

    test('has every region of the blueprint, in order', async ({ page }) => {
      await openShowcase(page);
      const order = await page
        .locator('[data-region]')
        .evaluateAll((els) => els.map((e) => e.dataset.region));
      expect(order).toEqual(REGIONS);
    });

    test('lays out per the blueprint: 16:9 stage, controls below it, panel beside sliders only when wide', async ({
      page,
    }) => {
      await openShowcase(page);
      const r = await page.evaluate(() => {
        const rect = (n) =>
          document.querySelector(`[data-region="${n}"]`).getBoundingClientRect().toJSON();
        return {
          stage: rect('stage'),
          playback: rect('playback'),
          panel: rect('panel'),
          sliders: rect('sliders'),
        };
      });
      expect(r.stage.right).toBeLessThanOrEqual(vp.width);
      expect(Math.abs(r.stage.width / r.stage.height - 16 / 9)).toBeLessThan(0.02);
      expect(r.playback.top).toBeGreaterThanOrEqual(r.stage.bottom - 0.5);
      if (vp.width >= 1024) {
        expect(Math.abs(r.panel.top - r.sliders.top)).toBeLessThan(2);
        expect(r.sliders.left).toBeGreaterThanOrEqual(r.panel.right - 0.5);
      } else {
        expect(r.sliders.top).toBeGreaterThanOrEqual(r.panel.bottom - 0.5);
      }
      expect(r.panel.right).toBeLessThanOrEqual(vp.width);
      expect(r.sliders.right).toBeLessThanOrEqual(vp.width);
    });

    test('draws a non-blank, identical star field on every load, and no text on the canvas', async ({
      page,
    }) => {
      const hashes = [];
      for (let i = 0; i < 2; i++) {
        await openShowcase(page);
        hashes.push(
          await tid(page, 'stage').evaluate((c) => {
            const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            let lit = 0;
            let h = 2166136261;
            for (let k = 0; k < d.length; k += 4) {
              if (d[k] + d[k + 1] + d[k + 2] > 150) lit++;
              h = Math.imul(h ^ (d[k] + 3 * d[k + 1] + 5 * d[k + 2]), 16777619) >>> 0;
            }
            return { lit, h };
          }),
        );
      }
      expect(hashes[0].lit).toBeGreaterThan(20);
      expect(hashes[1]).toEqual(hashes[0]);
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
    });

    test('canvas backing store follows the device pixel ratio', async ({ browser }) => {
      for (const dpr of [1, 2]) {
        const ctx = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          deviceScaleFactor: dpr,
        });
        const page = await ctx.newPage();
        await openShowcase(page);
        const m = await tid(page, 'stage').evaluate((c) => ({
          bw: c.width,
          cssw: c.getBoundingClientRect().width,
          ratio: window.devicePixelRatio,
        }));
        expect(m.ratio).toBe(dpr);
        expect(Math.abs(m.bw - Math.round(m.cssw * dpr))).toBeLessThanOrEqual(1);
        await ctx.close();
      }
    });
  });
}
