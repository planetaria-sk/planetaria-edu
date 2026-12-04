import { expect } from '@playwright/test';
import { SK, setRange, tid } from './helpers.js';

export const SLUG = 'geocentric-heliocentric';
export const SIM = `site/simulations/${SLUG}/`;
export const DAY = 86400;
export const SPAN = 300 * DAY;
export const AT_OPPOSITION = 150 * DAY;
export const SPEEDS = [5, 10, 20, 40];
/** The parts of the page, in order. */
export const REGIONS = [
  'title',
  'kind',
  'scale',
  'real',
  'stage',
  'view-helio',
  'sky-helio',
  'view-geo',
  'sky-geo',
  'side',
  'scene',
  'playback',
  'speed',
  'controls',
  'legend',
  'panel',
  'explanation',
];
/** What must be visible without scrolling on the wide windows. */
export const MODULE = REGIONS.filter((name) => name !== 'explanation');
/** The canvases of the page. */
export const CANVASES = ['stage', 'sky-helio', 'geo', 'sky-geo'];
const MARKS = ['mars', 'station1', 'opposition', 'station2'];
/** The canvas of each view and the labels that stand on it. */
export const VIEWS = {
  stage: ['helio-sun', 'helio-earth', 'helio-mars'],
  geo: ['geo-earth', 'geo-sun', 'geo-mars', 'geo-epicycle', 'geo-deferent'],
  'sky-helio': MARKS.map((name) => `sky-helio-${name}`),
  'sky-geo': MARKS.map((name) => `sky-geo-${name}`),
};

/** The parts of the page in the Venus scene, in order. */
export const VENUS_REGIONS = [
  'title',
  'kind',
  'scale',
  'real',
  'stage',
  'view-helio',
  'scope-helio',
  'view-geo',
  'scope-geo',
  'side',
  'scene',
  'playback',
  'speed',
  'controls',
  'legend',
  'panel',
  'observed',
  'explanation',
];
export const VENUS_MODULE = VENUS_REGIONS.filter(
  (name) => !['observed', 'explanation'].includes(name),
);
export const VENUS_CANVASES = [
  'stage',
  'scope-helio',
  'strip-helio',
  'geo',
  'scope-geo',
  'strip-geo',
];
export const VENUS_VIEWS = {
  stage: ['helio-sun', 'helio-earth', 'helio-venus'],
  geo: ['geo-earth', 'geo-sun', 'geo-venus', 'geo-epicycle', 'geo-deferent'],
};

/** The regions that are on the page, in order. */
export const shownRegions = (page) =>
  page
    .locator('[data-region]')
    .evaluateAll((all) => all.filter((e) => e.checkVisibility()).map((e) => e.dataset.region));

/** The system font, and a wide one that another machine may have in its place. */
export const FONTS = [null, "Verdana, 'DejaVu Sans', sans-serif"];

/** Sets one of `FONTS` on an open page. */
export async function useFont(page, family) {
  if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
}

/** The regions among `names` that reach below `height`, each with how far down it ends. */
export const below = (page, names, height) =>
  page.evaluate(
    ([ids, limit]) =>
      ids
        .map((n) => [
          n,
          Math.round(document.querySelector(`[data-region="${n}"]`).getBoundingClientRect().bottom),
        ])
        .filter(([, bottom]) => bottom > limit),
    [names, height],
  );

export async function openVenus(page, options) {
  await openSim(page, options);
  await tid(page, 'scene-venus').click();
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
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true', { timeout: 5000 });
  await expect(tid(page, 'show')).toBeVisible({ timeout: 2000 });
}

export const state = (page) => page.evaluate(() => window.sim009.session.getState());
export const clock = (page) =>
  page.evaluate(() => {
    const c = window.sim009.clock;
    return { time: c.time, state: c.state, rate: c.rate, finished: c.finished };
  });
export const scrubTo = (page, offset) => setRange(tid(page, 'scrub'), offset);
export const setSpeed = (page, days) => setRange(tid(page, 'speed'), SPEEDS.indexOf(days));
export const value = (page, row) => page.locator(`[data-row="${row}"] .value`);
export const text = (key) => SK[`sim009.${key}`];

/** Everything a reset must restore, and what a picture is compared by. */
export const snapshot = (page) =>
  page.evaluate(() => ({
    text: document.body.innerText,
    inputs: [...document.querySelectorAll('input, select')].map((e) => [e.value, e.checked]),
    pictures: [...document.querySelectorAll('canvas')]
      .filter((c) => c.checkVisibility())
      .map((c) => c.toDataURL()),
  }));

/**
 * Renders a day and reports, for every view on the page, the labels and drawn points that leave
 * it, and the offset of each visible label from its anchor.
 */
export const survey = (page, days, parameters = {}, shownViews = VIEWS) =>
  page.evaluate(
    ([offset, extra, views]) => {
      window.sim009.renderFrame({ offset, ...extra }, 0, 60);
      const layoutOf = {
        stage: () => window.sim009.helioLayout(),
        geo: () => window.sim009.geoLayout(),
        'sky-helio': () => window.sim009.skyLayout('helio'),
        'sky-geo': () => window.sim009.skyLayout('geo'),
      };
      const strays = [];
      const offsets = {};
      for (const [view, names] of Object.entries(views)) {
        const canvas = document.querySelector(`[data-testid="${view}"]`);
        if (!canvas.checkVisibility()) continue;
        const c = canvas.getBoundingClientRect();
        const out = (x, y) => x < -0.5 || y < -0.5 || x > c.width + 0.5 || y > c.height + 0.5;
        const l = layoutOf[view]();
        const points = view.startsWith('sky')
          ? [l.planet, l.point]
          : [l.earth, l.sun, l.planet, ...(l.trace ?? []), ...(l.epicycle ?? [])];
        if (points.some((p) => out(p.x, p.y))) strays.push(`${view} point`);
        for (const name of names) {
          const node = document.querySelector(`[data-testid="label-${name}"]`);
          if (node.hidden) continue;
          const b = node.getBoundingClientRect();
          if (b.width === 0 || out(b.left - c.left, b.top - c.top)) strays.push(name);
          if (out(b.right - c.left, b.bottom - c.top)) strays.push(name);
          const anchor = l.labels.find((a) => name.endsWith(a.name));
          offsets[name] = [
            b.left + b.width / 2 - c.left - anchor.x,
            b.top + b.height / 2 - c.top - anchor.y,
          ];
        }
      }
      return { strays, offsets };
    },
    [days * DAY, parameters, shownViews],
  );
