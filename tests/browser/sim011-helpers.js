import { expect } from '@playwright/test';
import { SK, setRange, tid } from './helpers.js';

export const SLUG = 'jupiter-moons';
export const SIM = `site/simulations/${SLUG}/`;
export const DAY = 86400;
export const HOUR = 3600;
export const NBSP = ' ';
export const SPEEDS = [2, 6, 12, 24];
export const MOONS = ['io', 'europa', 'ganymede', 'callisto'];
/** The parts of the page, in order. */
export const REGIONS = [
  'title',
  'kind',
  'scale',
  'stage',
  'view-telescope',
  'view-above',
  'notebook',
  'record',
  'dates',
  'playback',
  'speed',
  'controls',
  'panel',
  'moons',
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
  await expect(tid(page, 'next-night')).toBeVisible({ timeout: 2000 });
}

export const state = (page) => page.evaluate(() => window.sim011.session.getState());
export const clock = (page) =>
  page.evaluate(() => {
    const c = window.sim011.clock;
    return { time: c.time, state: c.state, rate: c.rate, finished: c.finished, end: c.endTime };
  });
export const scrubTo = (page, offset) => setRange(tid(page, 'scrub'), offset);
export const setSpeed = (page, hours) => setRange(tid(page, 'speed'), SPEEDS.indexOf(hours));
export const value = (page, row) => page.locator(`[data-row="${row}"] .value`);
export const cell = (page, moon, column) =>
  page.locator(`tr[data-moon="${moon}"] [data-column="${column}"]`);
/** A date as the page writes it in words. */
export const words = (day, month, year) =>
  `${day}.${NBSP}${SK[`date.month.${month}`]}${NBSP}${year}`;
export const rowDates = (page) =>
  page.locator('[data-region="notebook"] li .night').allInnerTexts();

export async function chooseDate(page, day, month, year) {
  await tid(page, 'part-modern').click();
  await tid(page, 'year').selectOption(String(year));
  await tid(page, 'month').selectOption(String(month));
  await tid(page, 'day').selectOption(String(day));
}

/** Everything a reset must restore, and what a picture is compared by. */
export const snapshot = (page) =>
  page.evaluate(() => ({
    text: document.body.innerText,
    inputs: [...document.querySelectorAll('input, select')].map((e) => [e.value, e.checked]),
    pictures: [...document.querySelectorAll('canvas')].map((c) => c.toDataURL()),
  }));
