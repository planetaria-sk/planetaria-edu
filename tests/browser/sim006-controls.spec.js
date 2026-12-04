import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, boxes, tid } from './helpers.js';
import {
  openSim,
  clock,
  state,
  arrivals,
  holdAt,
  scrubTo,
  status,
  visibleImages,
} from './sim006-helpers.js';

/**
 * Light of the telescope canvas in the middle of an image of the supernova. The canvas is clear
 * where nothing is drawn, so a colour counts only as far as it is opaque.
 */
const brightness = (page, id) =>
  page.evaluate((image) => {
    const { layout, session } = window.sim006;
    const canvas = document.querySelector('[data-testid="stage-telescope"]');
    const spot = layout({ ...session.getState(), images: [{ id: image, visible: true, fade: 1 }] })
      .telescope.images[0];
    const scale = canvas.width / canvas.getBoundingClientRect().width;
    const [r, g, b, alpha] = canvas
      .getContext('2d')
      .getImageData(Math.round(spot.x * scale), Math.round(spot.y * scale), 1, 1).data;
    return ((r + g + b) * alpha) / 255;
  }, id);

for (const vp of VIEWPORTS) {
  test.describe(`SIM-006 controls at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('plays, pauses, resumes and resets to the exact start', async ({ page }) => {
      await openSim(page);
      const initial = await state(page);
      const toggle = tid(page, 'play-toggle');
      await expect(toggle).toHaveText(SK['controls.play']);
      await toggle.click();
      await expect.poll(async () => (await clock(page)).time).toBeGreaterThan(0.01);
      await expect(status(page)).toHaveText(SK['sim006.status.travelling']);
      await toggle.click();
      await expect(toggle).toHaveText(SK['controls.resume']);
      const held = (await clock(page)).time;
      await page.waitForTimeout(250);
      expect((await clock(page)).time).toBe(held);
      await toggle.click();
      await expect.poll(async () => (await clock(page)).time).toBeGreaterThan(held);
      await tid(page, 'reset').click();
      expect(await state(page)).toEqual(initial);
      expect((await clock(page)).state).toBe('stopped');
    });

    test('scrubs through every state, named in words', async ({ page }) => {
      await openSim(page);
      const [first, second, third, fourth, fifth] = await arrivals(page);
      for (const [progress, phase, images] of [
        [0.1, 'travelling', 0],
        [first + 0.01, 'first', 1],
        [second + 0.01, 'second', 2],
        [third + 0.01, 'third', 3],
        [fourth + 0.01, 'fourth', 4],
        [0.7, 'waiting', 4],
        [fifth + 0.02, 'fifth', 5],
        [1, 'finished', 5],
        [0, 'ready', 0],
      ]) {
        await scrubTo(page, progress);
        await expect(status(page)).toHaveText(SK[`sim006.status.${phase}`]);
        expect(await visibleImages(page)).toBe(images);
        await expect(tid(page, 'label-fifth')).toBeVisible({ visible: images === 5 });
      }
      await scrubTo(page, 1);
      await expect(tid(page, 'play-toggle')).toBeDisabled();
      await expect(tid(page, 'reset')).toBeEnabled();
    });

    test('lights an image exactly when its pulse arrives', async ({ page }) => {
      await openSim(page);
      const order = await page.evaluate(() => window.sim006.order);
      const times = await arrivals(page);
      for (const [i, id] of order.entries()) {
        await holdAt(page, times[i] - 0.002);
        const before = await brightness(page, id);
        expect((await state(page)).paths.find((p) => p.id === id).arrived).toBe(false);
        await holdAt(page, times[i] + 0.03);
        expect((await state(page)).paths.find((p) => p.id === id).arrived).toBe(true);
        expect(await brightness(page, id), id).toBeGreaterThan(before + 150);
      }
    });

    test('moves nothing while the words change', async ({ page }) => {
      await openSim(page);
      const before = await boxes(page);
      for (const progress of [0.1, 0.39, 0.7, 0.95, 1]) {
        await holdAt(page, progress);
        await page.evaluate(() => window.scrollTo(0, 0));
        expect(await boxes(page), `at ${progress}`).toEqual(before);
      }
    });

    test('with reduced motion steps from arrival to arrival and never runs', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      const toggle = tid(page, 'play-toggle');
      const step = tid(page, 'step');
      await expect(toggle).toBeDisabled();
      await expect(step).toHaveText(SK['sim006.step']);
      const before = await boxes(page);
      for (const images of [1, 2, 3, 4, 5]) {
        await step.click();
        expect(await visibleImages(page)).toBe(images);
        expect((await clock(page)).state).toBe('stopped');
        await expect(toggle).toBeDisabled();
      }
      await step.click();
      await expect(status(page)).toHaveText(SK['sim006.status.finished']);
      await expect(step).toBeDisabled();
      await page.evaluate(() => window.scrollTo(0, 0));
      expect(await boxes(page)).toEqual(before);
      await scrubTo(page, 0.5);
      await expect(toggle).toBeDisabled();
      await expect(step).toBeEnabled();
      const held = (await clock(page)).time;
      await page.waitForTimeout(250);
      expect((await clock(page)).time).toBe(held);
      await tid(page, 'reset').click();
      await expect(status(page)).toHaveText(SK['sim006.status.ready']);
      await expect(toggle).toBeDisabled();
    });

    test('is operated by keyboard in the order the controls are seen', async ({ page }) => {
      await openSim(page);
      await tid(page, 'reset').focus();
      for (const id of ['play-toggle', 'scrub', 'labels-switch']) {
        await page.keyboard.press('Tab');
        await expect(tid(page, id)).toBeFocused();
      }
      await tid(page, 'scrub').focus();
      await page.keyboard.press('End');
      await expect(status(page)).toHaveText(SK['sim006.status.finished']);
    });
  });
}
