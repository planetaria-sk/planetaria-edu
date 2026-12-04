import { expect } from '@playwright/test';
import { setRange, tid } from './helpers.js';

export const SLUG = 'supernova-refsdal';
export const SIM = `site/simulations/${SLUG}/`;
export const NBSP = '\u00a0';

/** Opens the page and waits until its scripts report ready. */
export async function openSim(page, { base = '/', reducedMotion = false } = {}) {
  await page.emulateMedia({ reducedMotion: reducedMotion ? 'reduce' : 'no-preference' });
  await page.addInitScript(() => {
    window.__textDrawn = false;
    for (const name of ['fillText', 'strokeText']) {
      const original = CanvasRenderingContext2D.prototype[name];
      CanvasRenderingContext2D.prototype[name] = function (...args) {
        window.__textDrawn = true;
        return original.apply(this, args);
      };
    }
  });
  const response = await page.goto(`${base}${SIM}`);
  expect(response.status(), 'the page is served').toBe(200);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true', { timeout: 5000 });
  await expect(tid(page, 'scrub')).toBeVisible();
}

export const state = (page) => page.evaluate(() => window.sim006.session.getState());
export const clock = (page) =>
  page.evaluate(() => {
    const c = window.sim006.clock;
    return { time: c.time, state: c.state, finished: c.finished };
  });
export const arrivals = (page) => page.evaluate(() => window.sim006.arrivals);
export const holdAt = (page, progress) =>
  page.evaluate((p) => window.sim006.clock.seek(p), progress);
export const scrubTo = (page, progress) => setRange(tid(page, 'scrub'), progress);
/** The one status of the page: what the readout above the scrub slider says. */
export const status = (page) => tid(page, 'scrub-readout');
export const visibleImages = async (page) =>
  (await state(page)).images.filter((image) => image.visible).length;
