import { expect } from '@playwright/test';
import { setRange, tid } from './helpers.js';

export const SLUG = 'planetary-transits';
export const SIM = `site/simulations/${SLUG}/`;
export const HOUR = 3600;
export const SYSTEMS = [
  'mars',
  'earth',
  'neptune',
  'saturn',
  'jupiter',
  'earth-moon',
  'saturn-rings',
  'hd-209458-b',
  'gj-1214-b',
  'toi-1075-b',
  'model-moon',
  'model-ring',
];
/** The parts of the page, in order. */
export const REGIONS = [
  'title',
  'kind',
  'scale',
  'views',
  'stage',
  'curve',
  'side',
  'choice',
  'playback',
  'timescale',
  'controls',
  'panel',
  'explanation',
];
/** What must be visible without scrolling on the wide windows. */
export const MODULE = REGIONS.filter((name) => name !== 'explanation');
export const ROWS = [
  'starRadius',
  'planetRadius',
  'ratio',
  'maxDepth',
  'maxPpm',
  'depth',
  'ppm',
  'brightness',
  'duration',
];
/** The system font, and a wide one that another machine may have in its place. */
export const FONTS = [null, "Verdana, 'DejaVu Sans', sans-serif"];

export async function useFont(page, family) {
  if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
}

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
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true', { timeout: 8000 });
  await expect(tid(page, 'system')).toBeVisible({ timeout: 2000 });
}

export const state = (page) =>
  page.evaluate(() => {
    const { curve, ...rest } = window.sim005.session.getState();
    return { ...rest, samples: curve.times.length };
  });
export const clock = (page) =>
  page.evaluate(() => {
    const c = window.sim005.clock;
    return { time: c.time, state: c.state, rate: c.rate, finished: c.finished };
  });
export const select = (page, id) => tid(page, 'system').selectOption(id);
export const scrubTo = (page, progress) => setRange(tid(page, 'scrub'), progress);
export const value = (page, row) => page.locator(`[data-row="${row}"] .value`);

/** Everything a reset must restore, and what a picture is compared by. */
export const snapshot = (page) =>
  page.evaluate(() => ({
    text: document.body.innerText,
    inputs: [...document.querySelectorAll('input, select')].map((e) => [
      e.value,
      e.checked,
      e.disabled,
    ]),
    pictures: [...document.querySelectorAll('canvas')].map((c) => c.toDataURL()),
  }));

/** The bottom of the lowest part of the module. */
export const bottomOfModule = (page) =>
  page.evaluate((names) => {
    window.scrollTo(0, 0);
    return Math.max(
      ...names.map(
        (n) => document.querySelector(`[data-region="${n}"]`).getBoundingClientRect().bottom,
      ),
    );
  }, MODULE);

/** Pairs of words that lie on each other. */
export const clashes = (page, selector) =>
  page.evaluate((selector) => {
    const shown = [...document.querySelectorAll(selector)]
      .filter((e) => e.checkVisibility({ visibilityProperty: true }) && e.textContent)
      .map((e) => [e.textContent, e.getBoundingClientRect()]);
    const out = [];
    shown.forEach(([a, r], i) => {
      for (const [b, q] of shown.slice(i + 1)) {
        const apart =
          r.right <= q.left || q.right <= r.left || r.bottom <= q.top || q.bottom <= r.top;
        if (!apart) out.push(`${a} on ${b}`);
      }
    });
    return out;
  }, selector);
