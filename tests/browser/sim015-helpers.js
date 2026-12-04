import { expect } from '@playwright/test';
import { tid } from './helpers.js';

export const SLUG = 'image-cutouts';
export const SIM = `site/simulations/${SLUG}/`;
export const SHOWN = 24;

/** Opens the page and waits until the image is loaded and searched. */
export async function openSim(page, { base = '/', reducedMotion = false } = {}) {
  await page.emulateMedia({ reducedMotion: reducedMotion ? 'reduce' : 'no-preference' });
  const response = await page.goto(`${base}${SIM}`);
  expect(response.status(), 'the page is served').toBe(200);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true', { timeout: 10000 });
  await expect(tid(page, 'find')).toBeVisible({ timeout: 2000 });
}

export const state = (page) => page.evaluate(() => window.sim015.session.getState());
export const phase = async (page) => (await state(page)).phase;
/** Moves the clock to a time, without waiting. */
export const holdAt = (page, time) => page.evaluate((t) => window.sim015.clock.seek(t), time);

/** Stops the running clock at a time, for a look at a moment of an animation. */
export const freezeAt = (page, time) =>
  page.evaluate((t) => {
    window.sim015.clock.pause();
    window.sim015.clock.seek(t);
  }, time);

/** Presses the first button and goes to the end of the marking. */
export async function toMarked(page) {
  await tid(page, 'find').click();
  await holdAt(page, 100);
  expect(await phase(page)).toBe('marked');
}

/** Presses both buttons and goes to the end of the travel. */
export async function toFilled(page) {
  await toMarked(page);
  await tid(page, 'save').click();
  await holdAt(page, 100);
  expect(await phase(page)).toBe('filled');
}

/** The centre of rectangle i (from 0) on the stage, in page coordinates. */
export async function rectCentre(page, i) {
  const box = await tid(page, `rect-${i + 1}`).boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

export const clickRect = async (page, i) => {
  await tid(page, `rect-${i + 1}`).scrollIntoViewIfNeeded();
  const { x, y } = await rectCentre(page, i);
  await page.mouse.click(x, y);
};

export const chosen = async (page) => (await state(page)).chosen;
