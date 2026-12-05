import { expect } from '@playwright/test';
import { SK, setRange, tid } from './helpers.js';

export const SLUG = 'galaxy-rotation-curves';
export const SIM = `site/simulations/${SLUG}/`;
export const MEGAYEAR = 1e6 * 365.25 * 86400;
export const SPEEDS = [10, 25, 50, 100];
/** The parts of the page, in order. */
export const REGIONS = [
  'title',
  'kind',
  'scale',
  'stage',
  'view-chart',
  'view-galaxy',
  'view-solar',
  'dark',
  'distance',
  'playback',
  'speed',
  'controls',
  'panel',
  'explanation',
];
/** What must be visible without scrolling on the wide windows. */
export const MODULE = REGIONS.filter((name) => name !== 'explanation');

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
  expect(response.status(), 'the simulation page is served').toBe(200);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true', { timeout: 5000 });
  await expect(tid(page, 'dark')).toBeVisible({ timeout: 2000 });
}

export const state = (page) => page.evaluate(() => window.sim012.session.getState());
export const clock = (page) =>
  page.evaluate(() => {
    const c = window.sim012.clock;
    return { time: c.time, state: c.state, rate: c.rate, finished: c.finished, end: c.endTime };
  });
export const scrubTo = (page, offset) => setRange(tid(page, 'scrub'), offset);
export const setDark = (page, amount) => setRange(tid(page, 'dark'), amount);
export const setDistance = (page, kpc) => setRange(tid(page, 'distance'), kpc);
export const setSpeed = (page, speed) => setRange(tid(page, 'speed'), SPEEDS.indexOf(speed));
export const value = (page, row) => page.locator(`[data-row="${row}"] .value`);
export const share = (percent) => SK['sim012.share'].replace('{share}', String(percent));

/** Everything a reset must restore, and what a picture is compared by. */
export const snapshot = (page) =>
  page.evaluate(() => ({
    text: document.body.innerText,
    inputs: [...document.querySelectorAll('input, select')].map((e) => [e.value, e.checked]),
    pictures: [...document.querySelectorAll('canvas')].map((c) => c.toDataURL()),
  }));
