import { test, expect } from '@playwright/test';
import { openSim, holdAt, stageImage, state, starsOf } from './sim016-helpers.js';

test.describe('SIM-016 pictures', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('shows in each cut-out the pixels of the image around its star', async ({ page }) => {
    await openSim(page);
    await holdAt(page, 400); // every star found, none dimmed
    const wrong = await page.evaluate(async () => {
      const image = new Image();
      image.src = new URL('../../assets/images/nasa-tess-first-light-crop.png', location.href).href;
      await image.decode();
      const copy = Object.assign(document.createElement('canvas'), { width: 500, height: 500 });
      const real = copy.getContext('2d');
      real.drawImage(image, 0, 0);
      const found = [];
      for (const star of window.sim016.session.getState().stars) {
        const cut = document.querySelector(`[data-testid="cutout-${star.number}"]`);
        const shown = cut.getContext('2d');
        const left = Math.round(star.x) - 6;
        const top = Math.round(star.y) - 6;
        for (let j = 0; j < 12; j++) {
          for (let i = 0; i < 12; i++) {
            const a = real.getImageData(left + i, top + j, 1, 1).data.join();
            const at = (k, size) => Math.floor(((k + 0.5) * size) / 12);
            const b = shown.getImageData(at(i, cut.width), at(j, cut.height), 1, 1).data.join();
            if (a !== b) found.push([star.number, i, j, a, b]);
          }
        }
      }
      return found.slice(0, 5);
    });
    expect((await state(page)).stars).toHaveLength(7);
    expect(wrong).toEqual([]);
  });

  test('dims the cut-out while its star is dimmed, and no longer after (SIM-016.7)', async ({
    page,
  }) => {
    await openSim(page);
    const found = (await starsOf(page)).find((one) => one.kind === 'short');
    const middle = () =>
      page.evaluate((n) => {
        const cut = document.querySelector(`[data-testid="cutout-${n}"]`);
        const { data } = cut.getContext('2d').getImageData(cut.width / 2, cut.height / 2, 1, 1);
        return data[0] + data[1] + data[2];
      }, found.number);
    const after = found.first + found.length + 0.5;
    await holdAt(page, after);
    const normal = await middle();
    await holdAt(page, found.first + found.length / 2);
    expect(await middle()).toBeLessThan((1 - found.depth + 0.1) * normal);
    await holdAt(page, after);
    expect(await middle()).toBe(normal);
  });

  test('records each light curve as the run goes on (SIM-016.7 and .8)', async ({ page }) => {
    await openSim(page);
    /** How far across its curve the record of star 1 reaches, as a share of the width. */
    const reach = () =>
      page.evaluate(() => {
        const curve = document.querySelector('[data-testid="row-1"] .row-curve');
        const { data } = curve.getContext('2d').getImageData(0, 0, curve.width, curve.height);
        for (let x = curve.width - 1; x >= 0; x--) {
          for (let y = 0; y < curve.height; y++) {
            if (data[4 * (y * curve.width + x) + 3] > 60) return x / curve.width;
          }
        }
        return 0;
      });
    for (const time of [100, 200, 300, 400]) {
      await holdAt(page, time);
      expect(Math.abs((await reach()) - time / 400), String(time)).toBeLessThan(0.02);
    }
  });

  test('enlarges the image on the stage without smoothing', async ({ page }) => {
    await openSim(page);
    const wrong = await page.evaluate(async () => {
      const image = new Image();
      image.src = new URL('../../assets/images/nasa-tess-first-light-crop.png', location.href).href;
      await image.decode();
      const copy = Object.assign(document.createElement('canvas'), { width: 500, height: 500 });
      const real = copy.getContext('2d');
      real.drawImage(image, 0, 0);
      const stage = document.querySelector('[data-testid="stage"]');
      const shown = stage.getContext('2d');
      let wrong = 0;
      for (let k = 0; k < 500; k += 23) {
        for (let l = 0; l < 500; l += 23) {
          const at = (n) => Math.floor(((n + 0.5) * stage.width) / 500);
          const a = real.getImageData(k, l, 1, 1).data.join();
          if (shown.getImageData(at(k), at(l), 1, 1).data.join() !== a) wrong += 1;
        }
      }
      return wrong;
    });
    expect(wrong).toBe(0);
  });

  test('draws the same frame for the same moment', async ({ page }) => {
    await openSim(page);
    const frame = () => page.evaluate(() => window.sim016.renderFrame({}, 300, 30));
    expect((await frame()).time).toBe(200);
    const first = await stageImage(page);
    await holdAt(page, 400); // seven stars circled
    expect(await stageImage(page)).not.toBe(first);
    await frame();
    expect(await stageImage(page)).toBe(first);
  });
});
