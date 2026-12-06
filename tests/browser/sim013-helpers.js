import { expect } from '@playwright/test';
import { SK, tid } from './helpers.js';

export const SLUG = 'stellar-parallax';
export const SIM = `site/simulations/${SLUG}/`;
export const STARS = ['proxima', 'cyg61', 'vega', 'delCep', 'rsPup'];
export const INSTRUMENTS = ['ground', 'hipparcos', 'hubble', 'gaia'];
export const TOP_LABELS = ['sun', 'earth', 'star', 'second', 'background', 'angle'];
export const SKY_LABELS = ['star', 'second'];
export const NNBSP = '\u202f';
export const NBSP = '\u00a0';
/** What must be visible without scrolling on the wide windows. */
export const MODULE = [
  'title',
  'kind',
  'scale',
  'assumptions',
  'view-top',
  'view-sky',
  'notes',
  'playback',
  'timescale',
  'distance',
  'stars',
  'instruments',
  'params',
  'panel',
];
export const FONTS = [null, "Verdana, 'DejaVu Sans', sans-serif"];

export const text = (key, tokens = {}) =>
  Object.entries(tokens).reduce(
    (out, [name, value]) => out.replaceAll(`{${name}}`, value),
    SK[`sim013.${key}`] ?? `missing ${key}`,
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
  await expect(tid(page, 'star-proxima')).toBeVisible({ timeout: 2000 });
}

export const useFont = (page, family) =>
  family ? page.addStyleTag({ content: `:root { --font-body: ${family}; }` }) : null;
export const state = (page) =>
  page.evaluate(() => {
    const s = window.sim013.session.getState();
    return {
      preset: s.preset,
      parsecs: s.parsecs,
      latitude: s.latitude,
      time: s.time,
      instrument: s.instrument,
      allLimits: s.allLimits,
      marks: s.marks,
      second: s.second && s.second.parsecs,
      magnification: s.magnification,
      canStep: s.canStep,
    };
  });
export const clock = (page) =>
  page.evaluate(() => {
    const c = window.sim013.clock;
    return { time: c.time, state: c.state, finished: c.finished, end: c.endTime };
  });
export const choose = (page, star) => tid(page, `star-${star}`).click();
export const measureWith = (page, instrument) => tid(page, `instrument-${instrument}`).click();
export const run = (page, method, value) =>
  page.evaluate(([m, v]) => window.sim013.session[m](v), [method, value]);
export const value = (page, row) => page.locator(`[data-row="${row}"] .value`);
export const region = (page, name) => page.locator(`[data-region="${name}"]`).boundingBox();
export const pictures = (page) =>
  page.evaluate(() =>
    ['stage', 'sky'].map((id) => document.querySelector(`[data-testid="${id}"]`).toDataURL()),
  );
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
/** The pairs of visible texts on the pictures and the limit marks that lie on one another. */
export const crossings = (page) =>
  page.evaluate(() =>
    ['[data-region="view-top"] .view-box', '[data-region="view-sky"] .view-box', '.limits'].flatMap(
      (selector) => {
        const names = [
          ...document.querySelectorAll(
            `${selector} .body-label, ${selector} .stage-note, ${selector} .limit-name`,
          ),
        ]
          .filter((e) => e.checkVisibility({ visibilityProperty: true }))
          .map((e) => [e.dataset.testid, e.getBoundingClientRect()]);
        return names.flatMap(([a, p], i) =>
          names
            .slice(i + 1)
            .filter(
              ([, q]) =>
                p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom,
            )
            .map(([b]) => `${a} on ${b}`),
        );
      },
    ),
  );
