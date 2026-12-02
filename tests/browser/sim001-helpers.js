import { expect } from '@playwright/test';
import { setRange, tid } from './helpers.js';
import { at } from '../unit/_helpers/orbit.js';

export const SIM = 'site/simulations/earth-mars-communication/';
export const CLEAR = at(2027, 1, 1);
export const DISRUPTED = at(2019, 9, 2);
export const BLOCKED = at(2023, 11, 18);
export const END = at(2050, 1, 1);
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
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await expect(tid(page, 'send')).toBeVisible();
}

export const state = (page) => page.evaluate(() => window.sim001.session.getState());
export const clock = (page) =>
  page.evaluate(() => {
    const c = window.sim001.clock;
    return { time: c.time, state: c.state, rate: c.rate, finished: c.finished, end: c.endTime };
  });

export const scrubTo = (page, time) => setRange(tid(page, 'scrub'), time);
/** The orbital speed steps, days per second (A27). The slider holds the index of a step. */
export const SPEEDS = [1, 2, 5, 10, 20, 50];
export const setSpeed = (page, days) => setRange(tid(page, 'speed'), SPEEDS.indexOf(days));
export const value = (page, row) => page.locator(`[data-row="${row}"] .value`);

export const waitForPhase = (page, phase) =>
  page.waitForFunction((p) => window.sim001.session.getState().phase === p, phase, {
    timeout: 8000,
  });

/** Number of canvas pixels in the signal colour (#8ff0c8). */
export const signalPixels = (page) =>
  tid(page, 'stage').evaluate((canvas) => {
    const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (
        Math.abs(d[i] - 143) < 12 &&
        Math.abs(d[i + 1] - 240) < 12 &&
        Math.abs(d[i + 2] - 200) < 12
      )
        n++;
    }
    return n;
  });

/** Pauses a travelling signal at a fraction of its outbound leg. */
export const holdSignalAt = (page, fraction) =>
  page.evaluate((f) => {
    const { clock: c, session } = window.sim001;
    session.send();
    c.pause();
    const s = session.getState();
    c.seek(s.signal.departure + f * s.oneWay);
  }, fraction);
