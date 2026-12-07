// Shared helpers for the SIM-014 browser tests.
import { expect } from '@playwright/test';
import { SK, tid } from './helpers.js';

export const SLUG = 'angles-on-the-sky';
export const SIM = `site/simulations/${SLUG}/`;
export const STEPS = ['circle', 'half', 'quarter', 'phases'];
/** What must be visible on the wide windows. */
export const MODULE = ['title', 'kind', 'stage', 'steps', 'move', 'story', 'panel', 'params'];

export const text = (key, tokens = {}) =>
  Object.entries(tokens).reduce(
    (out, [name, value]) => out.replaceAll(`{${name}}`, value),
    SK[`sim014.${key}`] ?? `missing ${key}`,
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
  await expect(tid(page, 'step-circle')).toBeVisible({ timeout: 2000 });
  // The page has painted its first state: every run then repaints from the same one.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
}

export const state = (page) =>
  page.evaluate(() => {
    const { step, phase } = window.sim014.view;
    const { angles, composed } = window.sim014.state();
    return { step, phase, angles: angles.map((a) => a.id), composed };
  });

/** Chooses a step as a learner does. */
export const choose = (page, step) => tid(page, `step-${step}`).click();

export const value = (page, row) => page.locator(`[data-row="${row}"] .value`);
export const region = (page, name) => page.locator(`[data-region="${name}"]`).boundingBox();

/** The least contrast (WCAG 2) the page requires of a label against what is behind it. */
export const MIN_CONTRAST = 4.5;

/**
 * The contrast of each shown label among `ids` against what lies behind it: the colour of the
 * text against the colour of its own background laid over the mean colour of the picture under it.
 * @returns {Promise<{ id: string, ratio: number }[]>}
 */
export const contrastOfLabels = (page, ids) =>
  page.evaluate((wanted) => {
    const canvas = document.querySelector('[data-testid="stage"]');
    const ctx = canvas.getContext('2d');
    const box = canvas.getBoundingClientRect();
    const scale = canvas.width / box.width;
    const parse = (css) => {
      const [r, g, b, a = 1] = css.match(/[\d.]+/g).map(Number);
      return { r, g, b, a };
    };
    const luminance = ({ r, g, b }) => {
      const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    return wanted
      .map((id) => document.querySelector(`[data-testid="label-${id}"]`))
      .filter((e) => e && !e.hidden && e.checkVisibility())
      .map((e) => {
        const at = e.getBoundingClientRect();
        const x = Math.max(0, Math.round((at.left - box.left) * scale));
        const y = Math.max(0, Math.round((at.top - box.top) * scale));
        const w = Math.max(1, Math.round(at.width * scale));
        const h = Math.max(1, Math.round(at.height * scale));
        const { data } = ctx.getImageData(
          x,
          y,
          Math.min(w, canvas.width - x),
          Math.min(h, canvas.height - y),
        );
        const mean = { r: 0, g: 0, b: 0 };
        const n = data.length / 4;
        for (let i = 0; i < data.length; i += 4) {
          // Transparent pixels show the stage behind the canvas.
          const alpha = data[i + 3] / 255;
          mean.r += data[i] * alpha + 10 * (1 - alpha);
          mean.g += data[i + 1] * alpha + 16 * (1 - alpha);
          mean.b += data[i + 2] * alpha + 24 * (1 - alpha);
        }
        for (const k of ['r', 'g', 'b']) mean[k] /= n;
        const style = getComputedStyle(e);
        const back = parse(style.backgroundColor);
        const under = {
          r: back.r * back.a + mean.r * (1 - back.a),
          g: back.g * back.a + mean.g * (1 - back.a),
          b: back.b * back.a + mean.b * (1 - back.a),
        };
        const l1 = luminance(parse(style.color));
        const l2 = luminance(under);
        return {
          id: e.dataset.testid.replace('label-', ''),
          ratio: (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05),
        };
      });
  }, ids);
