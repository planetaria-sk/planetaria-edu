import { expect } from '@playwright/test';
import { SK, setRange, tid } from './helpers.js';

export const SLUG = 'mars-retrograde-motion';
export const SIM = `site/simulations/${SLUG}/`;
export const DAY = 86400;
export const SPAN = 200 * DAY;
export const NBSP = ' ';
export const SPEEDS = [2, 5, 10, 20];
/** The parts of the page, in order. */
export const REGIONS = [
  'title',
  'kind',
  'scale',
  'stage',
  'view-top',
  'view-sky',
  'legend',
  'playback',
  'speed',
  'controls',
  'panel',
  'explanation',
];
/** What must be visible without scrolling on the wide windows. */
export const MODULE = REGIONS.filter((name) => name !== 'explanation');
/** The default opposition, 19 February 2027, starts its window on 11 November 2026. */
export const AT_OPPOSITION = 100 * DAY;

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
  await expect(tid(page, 'opposition')).toBeVisible({ timeout: 2000 });
}

export const state = (page) => page.evaluate(() => window.sim010.session.getState());
export const clock = (page) =>
  page.evaluate(() => {
    const c = window.sim010.clock;
    return { time: c.time, state: c.state, rate: c.rate, finished: c.finished };
  });
export const scrubTo = (page, offset) => setRange(tid(page, 'scrub'), offset);
export const setSpeed = (page, days) => setRange(tid(page, 'speed'), SPEEDS.indexOf(days));
export const value = (page, row) => page.locator(`[data-row="${row}"] .value`);
/** A date as the page writes it in words. */
export const words = (day, month, year) =>
  `${day}.${NBSP}${SK[`date.month.${month}`]}${NBSP}${year}`;

/** Everything a reset must restore, and what a picture is compared by. */
export const snapshot = (page) =>
  page.evaluate(() => ({
    text: document.body.innerText,
    inputs: [...document.querySelectorAll('input, select')].map((e) => [e.value, e.checked]),
    top: document.querySelector('[data-testid="stage"]').toDataURL(),
    sky: document.querySelector('[data-testid="sky"]').toDataURL(),
  }));
