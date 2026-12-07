// Shared helpers for the SIM-022 browser tests.
import { expect } from '@playwright/test';
import { SK, tid } from './helpers.js';

export const SLUG = 'cosmic-distance-ladder';
export const SIM = `site/simulations/${SLUG}/`;
export const OBJECTS = [
  'moon',
  'sun',
  'saturn',
  'proxima',
  'pleiades',
  'centre',
  'smc',
  'andromeda',
  'virgo',
  'coma',
  'distant',
];
export const RUNGS = ['radar', 'parallax', 'cepheids', 'supernovae', 'redshift'];
export const STEPS = ['ladder', 'rungs', 'errors'];
/** What must be visible without scrolling on the wide windows, step by step. */
const HEAD = ['title', 'kind', 'steps', 'params', 'view', 'scale'];
export const MODULES = {
  ladder: [...HEAD, 'objects', 'panel', 'chain'],
  rungs: [...HEAD, 'rungs'],
  errors: [...HEAD, 'range', 'sliders', 'result'],
};
/** The first step is what the shared tests of the label switch see. */
export const MODULE = MODULES.ladder;
export const FONTS = [null, "Verdana, 'DejaVu Sans', sans-serif"];

export const text = (key, tokens = {}) =>
  Object.entries(tokens).reduce(
    (out, [name, value]) => out.replaceAll(`{${name}}`, value),
    SK[`sim022.${key}`] ?? `missing ${key}`,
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
  await expect(tid(page, 'step-ladder')).toBeVisible({ timeout: 2000 });
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
}

export const useFont = (page, family) =>
  family ? page.addStyleTag({ content: `:root { --font-body: ${family}; }` }) : null;
export const state = (page) => page.evaluate(() => window.sim022.session.getState());
export const choose = (page, object) =>
  page.evaluate((id) => window.sim022.session.chooseObject(id), object);
export const chooseBySelect = (page, object) => tid(page, 'object-select').selectOption(object);
export const goStep = (page, step) => tid(page, `step-${step}`).click();
/** Lets the glide of the marker end. */
export const settle = (page) =>
  page.waitForFunction(() => !window.sim022.session.getState().animating, null, {
    timeout: 3000,
  });
