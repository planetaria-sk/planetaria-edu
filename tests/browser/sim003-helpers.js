import { expect } from '@playwright/test';
import { SK, setRange, tid } from './helpers.js';

export const SIM = 'site/simulations/kepler-second-law/';
export const DAY = 86400;
/** The period of an orbit of 1 au around the Sun, s (Gaussian year, 365.2568983 d). */
export const PERIOD = 365.2568983 * DAY;
export const SPEEDS = [10, 20, 40, 80];
export const NBSP = '\u00a0';
export const half = (days) => (days * DAY) / 2;
export const A_END = (days = 60) => PERIOD / 4 + half(days);
export const B_END = (days = 60) => (3 * PERIOD) / 4 + half(days);

/** A string of the page with its unit symbol and other tokens filled in. */
export const s = (key, tokens = {}) =>
  Object.entries({ au: SK['sim003.unit.au'], ...tokens }).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, value),
    SK[`sim003.${key}`] ?? `missing ${key}`,
  );

/** Opens the simulation and waits until its scripts report ready. */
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
  await expect(tid(page, 'eccentricity')).toBeVisible({ timeout: 2000 });
}

export const state = (page) => page.evaluate(() => window.sim003.session.getState());
export const clock = (page) =>
  page.evaluate(() => {
    const c = window.sim003.clock;
    return { time: c.time, state: c.state, rate: c.rate, finished: c.finished };
  });
export const scrubTo = (page, time) => page.evaluate((t) => window.sim003.session.scrub(t), time);
export const setEccentricity = (page, e) => setRange(tid(page, 'eccentricity'), e);
export const setInterval = (page, days) => setRange(tid(page, 'interval'), days);
export const setSpeed = (page, days) => setRange(tid(page, 'speed'), SPEEDS.indexOf(days));
export const value = (page, row) => page.locator(`[data-row="${row}"] .value`);
/** Asks for the comparison and waits for its end. */
export async function compare(page) {
  await tid(page, 'compare').click({ timeout: 2000 });
  await expect(tid(page, 'comparison-equals')).toBeVisible({ timeout: 5000 });
}
export const waitForTime = (page, time) =>
  page.waitForFunction((t) => window.sim003.clock.time >= t, time, { timeout: 15000 });
