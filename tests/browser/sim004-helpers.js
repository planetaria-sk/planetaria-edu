import { expect } from '@playwright/test';
import { SK, tid } from './helpers.js';

export const SLUG = 'newton-cannon';
export const SIM = `site/simulations/${SLUG}/`;
export const PRESETS = [
  'car',
  'plane',
  'mach3',
  'mach10',
  'circular',
  'tenKm',
  'escape',
  'thirteenKm',
];
export const SLOW = PRESETS.slice(0, 4);
export const NNBSP = '\u202f';
export const NBSP = '\u00a0';
/** What must be visible without scrolling on the wide windows. */
export const MODULE = [
  'title',
  'kind',
  'scale',
  'assumptions',
  'stage',
  'playback',
  'timescale',
  'presets',
  'params',
  'panel',
];
export const FONTS = [null, "Verdana, 'DejaVu Sans', sans-serif"];

export const text = (key, tokens = {}) =>
  Object.entries(tokens).reduce(
    (out, [name, value]) => out.replaceAll(`{${name}}`, value),
    SK[`sim004.${key}`] ?? `missing ${key}`,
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
  await expect(tid(page, 'preset-car')).toBeVisible({ timeout: 2000 });
}

export const state = (page) =>
  page.evaluate(() => {
    const { preset, time, duration, fired, kind, finished, timeScale } =
      window.sim004.session.getState();
    return { preset, time, duration, fired, kind, finished, timeScale };
  });
export const clock = (page) =>
  page.evaluate(() => {
    const c = window.sim004.clock;
    return { time: c.time, state: c.state, rate: c.rate, finished: c.finished, end: c.endTime };
  });
export const choose = (page, preset) => tid(page, `preset-${preset}`).click();
/** Drags through time, to a share of the run. */
export const scrubShare = (page, share) =>
  page.evaluate((k) => {
    const { session } = window.sim004;
    session.scrub(k * session.getState().duration);
  }, share);
/** Fires every speed and ends on the given one, at the end of its run. */
export async function fireAll(page, last = 'thirteenKm') {
  await page.evaluate(
    ([all, end]) => {
      const { session } = window.sim004;
      for (const preset of [...all, end]) {
        session.choose(preset);
        session.scrub(session.getState().duration);
      }
    },
    [PRESETS, last],
  );
}
export const value = (page, row) => page.locator(`[data-row="${row}"] .value`);
export const unit = (page, row) => page.locator(`[data-row="${row}"] .unit`);
export const region = (page, name) => page.locator(`[data-region="${name}"]`).boundingBox();
/** The lowest edge of the module. */
export const lowest = (page) =>
  page.evaluate(
    (names) =>
      Math.max(
        ...names.map(
          (n) => document.querySelector(`[data-region="${n}"]`).getBoundingClientRect().bottom,
        ),
      ) + window.scrollY,
    MODULE,
  );
