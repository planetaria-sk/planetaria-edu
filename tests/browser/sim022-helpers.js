// Shared helpers for the SIM-022 browser tests.
import { expect } from '@playwright/test';
import { SK, tid } from './helpers.js';

export const SLUG = 'cosmic-distance-ladder';
export const SIM = `site/simulations/${SLUG}/`;
export const RUNGS = ['radar', 'parallax', 'cepheids', 'supernovae', 'redshift'];
export const METHODS = ['sirens', 'bao', 'cmb'];
export const WHERE = ['sun', 'proxima', 'lmc', 'andromeda', 'sn1994d', 'quasar3c273', 'jades'];
/** What must be visible without scrolling on the wide windows, in both views. */
export const MODULE = ['title', 'params', 'views', 'stage'];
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
  await expect(tid(page, 'view-ladder')).toBeVisible({ timeout: 2000 });
  await twoFrames(page);
}

export const twoFrames = (page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
export const useFont = (page, family) =>
  family ? page.addStyleTag({ content: `:root { --font-body: ${family}; }` }) : null;
export const state = (page) => page.evaluate(() => window.sim022.session.getState());
/** The span of the enlarged strips, in percent each side of the distance. */
export const ZOOM_SPAN = 25;
export const goView = async (page, view) => {
  await tid(page, `view-${view}`).click();
  await twoFrames(page);
};

/** The boxes of the text and the pictures on the visible stage, as the learner sees them. */
export const textBoxes = (page) =>
  page.evaluate(() => {
    const stage = document.querySelector('[data-testid="stage"]').parentElement;
    const origin = stage.getBoundingClientRect();
    const out = [];
    const take = (id, node, kind) => {
      if (!node.checkVisibility({ visibilityProperty: true })) return;
      const range = document.createRange();
      range.selectNodeContents(node);
      const r = kind === 'text' ? range.getBoundingClientRect() : node.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      out.push({
        id,
        x: r.x - origin.x,
        y: r.y - origin.y,
        width: r.width,
        height: r.height,
        stage: { width: origin.width, height: origin.height },
      });
    };
    stage
      .querySelectorAll('.otext')
      .forEach((n, i) => take(`text-${n.dataset.testid ?? i}`, n, 'text'));
    stage.querySelectorAll('.pic').forEach((n, i) => take(`pic-${i}`, n, 'box'));
    stage
      .querySelectorAll('.zoom')
      .forEach((n, i) => take(`zoom-${n.dataset.testid ?? i}`, n, 'box'));
    stage.querySelectorAll('.tick').forEach((n, i) => take(`tick-${i}`, n, 'text'));
    stage
      .querySelectorAll('.note, .strip-name, .edge-label')
      .forEach((n, i) => take(`note-${n.dataset.testid ?? i}`, n, 'text'));
    return out;
  });

export const overlaps = (a, b, gap = 0) =>
  a.x < b.x + b.width - gap &&
  b.x < a.x + a.width - gap &&
  a.y < b.y + b.height - gap &&
  b.y < a.y + a.height - gap;
