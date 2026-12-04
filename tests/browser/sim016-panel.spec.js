import { test, expect } from '@playwright/test';
import { VIEWPORTS, tid } from './helpers.js';
import { openSim, holdAt, row, star } from './sim016-helpers.js';

const boxes = (page) =>
  page.evaluate(() =>
    [
      ...document.querySelectorAll(
        '[data-region], .star-row, .row-curve, .row-badge, .playback button',
      ),
    ].map((e) => {
      const r = e.getBoundingClientRect();
      return [r.x, r.y + window.scrollY, r.width, r.height].map((v) => Math.round(v * 10));
    }),
  );

for (const vp of VIEWPORTS) {
  test.describe(`SIM-016 layout at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('moves nothing when stars are found, chosen or dimmed', async ({ page }) => {
      await openSim(page);
      const start = await boxes(page);
      expect(start.length).toBeGreaterThanOrEqual(16);
      for (const time of [25, 70, 180, 400]) {
        await holdAt(page, time);
        expect(await boxes(page), String(time)).toEqual(start);
      }
      await row(page, 3).click();
      expect(await boxes(page)).toEqual(start);
    });

    test('with reduced motion keeps the step button with the other buttons', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      const step = await tid(page, 'step').boundingBox();
      const reset = await tid(page, 'reset').boundingBox();
      if (vp.width >= 1024) {
        expect(step.y).toBe(reset.y);
        for (const family of [null, "Verdana, 'DejaVu Sans', sans-serif"]) {
          if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
          for (const region of ['library', 'controls']) {
            const box = await page.locator(`[data-region="${region}"]`).boundingBox();
            expect(box.y + box.height, region).toBeLessThanOrEqual(vp.height);
          }
        }
      }
      expect(
        await tid(page, 'scrub')
          .boundingBox()
          .then((b) => b.y),
      ).toBeGreaterThan(step.y);
    });

    test('keeps each number at one place by its star', async ({ page }) => {
      await openSim(page);
      await holdAt(page, 150);
      const offset = async () => {
        const a = await star(page, 2).boundingBox();
        const b = await tid(page, 'label-star-2').boundingBox();
        return [Math.round((b.x - a.x) * 10), Math.round((b.y - a.y) * 10)];
      };
      const first = await offset();
      await holdAt(page, 110);
      await row(page, 2).click();
      expect(await offset()).toEqual(first);
    });
  });
}
