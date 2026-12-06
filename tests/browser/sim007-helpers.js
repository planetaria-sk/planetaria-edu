import { expect } from '@playwright/test';
import { SK, setRange, tid } from './helpers.js';

export const SLUG = 'cepheids-and-distance';
export const SIM = `site/simulations/${SLUG}/`;
export const DAY = 86400;
export const SPEEDS = [1, 2, 5, 10];
export const PRESETS = ['equal', 'double', 'tenfold', 'periods', 'flux', 'smc', 'andromeda', 'v1'];
/** The parts of the page, in order. */
export const REGIONS = [
  'title',
  'kind',
  'scale',
  'stage',
  'view-sky',
  'view-space',
  'view-chart',
  'preset',
  'sliders',
  'playback',
  'speed',
  'controls',
  'panel',
  'explanation',
];
/** What must be visible without scrolling on the wide windows. */
export const MODULE = REGIONS.filter((name) => name !== 'explanation');
export const ROWS = [
  'distance',
  'period',
  'absolute-mean',
  'absolute-now',
  'apparent-mean',
  'apparent-now',
  'modulus',
  'ratio-luminosity',
  'ratio-flux-mean',
  'ratio-flux-now',
  'ratio-distance',
  'ratio-brightness',
  'ratio-fainter',
];
export const BODY_LABELS = [
  'sky-a',
  'sky-b',
  'space-observer',
  'space-a',
  'space-b',
  'space-milkyWay',
  'space-smc',
  'space-andromeda',
  'chart-a',
  'chart-b',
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
  expect(response.status(), 'the simulation page is served').toBe(200);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true', { timeout: 5000 });
  await expect(tid(page, 'preset')).toBeVisible({ timeout: 2000 });
}

export const state = (page) => page.evaluate(() => window.sim007.session.getState());
export const clock = (page) =>
  page.evaluate(() => {
    const c = window.sim007.clock;
    return { time: c.time, state: c.state, rate: c.rate, finished: c.finished, end: c.endTime };
  });
export const scrubTo = (page, time) => setRange(tid(page, 'scrub'), time);
export const setPeriod = (page, star, days) => setRange(tid(page, `period-${star}`), days);
/** The distance slider works in thousandths of log10 of the parsecs. */
export const setDistance = (page, star, parsecs) =>
  setRange(tid(page, `distance-${star}`), Math.round(1000 * Math.log10(parsecs)));
export const setSpeed = (page, speed) => setRange(tid(page, 'speed'), SPEEDS.indexOf(speed));
export const choose = (page, preset) => tid(page, 'preset').selectOption(preset);
export const cell = (page, row, star) => page.locator(`[data-row="${row}"] [data-star="${star}"]`);
export const ratio = (page, row) => page.locator(`[data-row="ratio-${row}"] .value`);
export const fill = (key, values) =>
  Object.entries(values).reduce((text, [name, v]) => text.replace(`{${name}}`, v), SK[key] ?? '');

/** Everything a reset must restore, and what a picture is compared by. */
export const snapshot = (page) =>
  page.evaluate(() => ({
    text: document.body.innerText,
    inputs: [...document.querySelectorAll('input, select')].map((e) => [e.value, e.checked]),
    pictures: [...document.querySelectorAll('canvas')].map((c) => c.toDataURL()),
  }));

/** Every pair of boxes of the stage that lie on each other: body labels, ticks and captions. */
export const clashes = (page) =>
  page.evaluate(() => {
    const boxes = [...document.querySelectorAll('.view-box .body-label, .view-box .tick')]
      .filter((e) => e.checkVisibility({ visibilityProperty: true }))
      .map((e) => [e.dataset.testid ?? e.textContent, e.getBoundingClientRect()]);
    const out = [];
    boxes.forEach(([a, r], i) => {
      for (const [b, q] of boxes.slice(i + 1)) {
        const apart =
          r.right <= q.left || q.right <= r.left || r.bottom <= q.top || q.bottom <= r.top;
        if (!apart) out.push(`${a} on ${b}`);
      }
    });
    return out;
  });
