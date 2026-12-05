// Helpers of the browser tests of SIM-016.
import { expect } from '@playwright/test';
import { dipShape } from '../../site/lib/core/star-field-state.js';
import { setRange, tid } from './helpers.js';

export const SLUG = 'star-field-transits';
export const SIM = `site/simulations/${SLUG}/`;
/** The regions that stand whole in a wide window. */
export const MODULE = [
  'title',
  'kind',
  'statement',
  'depth',
  'magnified',
  'stage',
  'legend',
  'controls',
  'library',
];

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
  expect(await page.evaluate(() => typeof window.sim016), 'the simulation is on the page').toBe(
    'object',
  );
}

export const state = (page) => page.evaluate(() => window.sim016.session.getState());
/** The stars of the page as the seed gives them, whatever the moment. */
export const starsOf = async (page) => (await state(page)).stars;
/** The starts of a star's dips within the 400 days. */
export const startsOf = ({ first, period }) =>
  Array.from({ length: Math.ceil((400 - first) / period) }, (_, n) => first + n * period);
export const clock = (page) =>
  page.evaluate(() => {
    const c = window.sim016.clock;
    return { time: c.time, state: c.state, finished: c.finished, rate: c.rate };
  });
export const holdAt = (page, time) => page.evaluate((t) => window.sim016.clock.seek(t), time);
export const scrubTo = (page, time) => setRange(tid(page, 'scrub'), time);
/** The middle of the full part of the first dip of a star, days. */
export const deepest = (found) => {
  const [from, to] = dipShape(found).filter((corner) => corner.level === 1);
  return found.first + (from.t + to.t) / 2;
};
export const row = (page, n) => tid(page, `row-${n}`);
export const star = (page, n) => tid(page, `star-${n}`);
export const stageImage = (page) => tid(page, 'stage').evaluate((c) => c.toDataURL());
export const noOverflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
