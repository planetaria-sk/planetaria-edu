import { expect } from '@playwright/test';
import { SK, setRange, tid } from './helpers.js';
import { at } from '../unit/_helpers/orbit.js';

export const SIM = 'site/simulations/hohmann-transfer/';
export const DAY = 86400;
export const DEFAULT = at(2026, 6, 1);
export const OPENS = at(2026, 9, 15);
export const CLOSES = at(2026, 12, 7);
export const INSIDE = at(2026, 10, 31);
export const LAST = at(2048, 3, 21);
export const NONE = at(2048, 6, 1);
export const END = at(2050, 1, 1);
export const NBSP = ' ';
export const SPEEDS = [10, 20, 50, 100];
export const STATUSES = [
  'ready',
  'waiting',
  'departing',
  'flying',
  'disrupted',
  'blocked',
  'arrived',
  'noWindow',
  'ended',
];
export { at };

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
  await expect(tid(page, 'launch')).toBeVisible();
}

export const state = (page) => page.evaluate(() => window.sim002.session.getState());
export const clock = (page) =>
  page.evaluate(() => {
    const c = window.sim002.clock;
    return { time: c.time, state: c.state, rate: c.rate, finished: c.finished };
  });
export const scrubTo = (page, time) => setRange(tid(page, 'scrub'), time);
export const setSpeed = (page, days) => setRange(tid(page, 'speed'), SPEEDS.indexOf(days));
export const value = (page, row) => page.locator(`[data-row="${row}"] .value`);

export const waitForPhase = (page, phase) =>
  page.waitForFunction((p) => window.sim002.session.getState().phase === p, phase, {
    timeout: 12000,
  });

/** Launches inside the 2026 window and holds the clock a number of days into the flight. */
export const holdFlightAt = (page, days, departure = INSIDE) =>
  page.evaluate(
    ([time, after]) => {
      const { clock: c, session } = window.sim002;
      session.scrub(time);
      session.launch();
      c.pause();
      session.scrub(time + after);
    },
    [departure, days * DAY],
  );

export const phaseText = (side, degrees) =>
  SK[`sim002.phase.${side}`]?.replace('{degrees}', String(degrees));

export const windowText = (kind, days) =>
  SK[`sim002.window.${kind}`]?.replace('{days}', String(days));
