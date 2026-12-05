import { expect } from '@playwright/test';
import { SK, tid } from './helpers.js';

export const SLUG = 'gravitational-lens';
export const SIM = `site/simulations/${SLUG}/`;
export const PRESETS = ['star', 'galaxy', 'cluster'];
export const SIDE_LABELS = ['source', 'lens', 'observer'];
export const SKY_LABELS = ['lens', 'ring', 'source', 'upper', 'lower', 'scale'];
export const LABELS = [
  ...SIDE_LABELS.map((name) => `side-${name}`),
  ...SKY_LABELS.map((name) => `sky-${name}`),
];
export const NNBSP = '\u202f';
export const NBSP = '\u00a0';
/** What must be visible without scrolling on the wide windows. */
export const MODULE = [
  'title',
  'kind',
  'scale',
  'assumptions',
  'view-side',
  'view-sky',
  'notes',
  'playback',
  'timescale',
  'mass',
  'presets',
  'params',
  'panel',
];
export const FONTS = [null, "Verdana, 'DejaVu Sans', sans-serif"];

export const text = (key, tokens = {}) =>
  Object.entries(tokens).reduce(
    (out, [name, value]) => out.replaceAll(`{${name}}`, value),
    SK[`sim008.${key}`] ?? `missing ${key}`,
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
  await expect(tid(page, 'preset-galaxy')).toBeVisible({ timeout: 2000 });
}

export const state = (page) =>
  page.evaluate(() => {
    const { preset, time, offset, massFactor, undeflected, outlines, canStep } =
      window.sim008.session.getState();
    return { preset, time, offset, massFactor, undeflected, ring: outlines.ring, canStep };
  });
export const clock = (page) =>
  page.evaluate(() => {
    const c = window.sim008.clock;
    return { time: c.time, state: c.state, finished: c.finished, end: c.endTime };
  });
export const choose = (page, preset) => tid(page, `preset-${preset}`).click();
export const place = (page, offset) =>
  page.evaluate((value) => window.sim008.session.setOffset(value), offset);
export const weigh = (page, factor) =>
  page.evaluate((value) => window.sim008.session.setMass(value), factor);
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
