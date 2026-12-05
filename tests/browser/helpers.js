import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { TEST_SUBPATH_PORT } from './ports.js';

export const VIEWPORTS = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 },
];

export const SHOWCASE = '/tests/showcase/index.html';
export const SUBPATH_BASE = `http://127.0.0.1:${TEST_SUBPATH_PORT}/sub/path/`;

// A locale file that does not exist yet reads as empty, so that a test fails on its
// assertion instead of failing to load.
function readJson(rel) {
  try {
    return JSON.parse(readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8'));
  } catch {
    return {};
  }
}

/** The Slovak draft strings as the page must show them (read from the locale files). */
export const SK = {
  ...readJson('site/locales/sk/common.json'),
  ...readJson('tests/showcase/locales/sk/showcase.json'),
  ...readJson('site/locales/sk/sim-001.json'),
  ...readJson('site/locales/sk/sim-002.json'),
  ...readJson('site/locales/sk/sim-003.json'),
  ...readJson('site/locales/sk/sim-004.json'),
  ...readJson('site/locales/sk/sim-005.json'),
  ...readJson('site/locales/sk/sim-006.json'),
  ...readJson('site/locales/sk/sim-007.json'),
  ...readJson('site/locales/sk/sim-008.json'),
  ...readJson('site/locales/sk/sim-009.json'),
  ...readJson('site/locales/sk/sim-010.json'),
  ...readJson('site/locales/sk/sim-011.json'),
  ...readJson('site/locales/sk/sim-012.json'),
  ...readJson('site/locales/sk/sim-015.json'),
  ...readJson('site/locales/sk/sim-016.json'),
  ...readJson('site/locales/sk/landing.json'),
  ...readJson('site/locales/sk/reserved.json'),
};

/** Collects everything that must stay empty on a clean page. */
export function watch(page) {
  const problems = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning')
      problems.push(`console.${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()}`));
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  return problems;
}

/** Opens the showcase and waits until its scripts report ready. */
export async function openShowcase(page, { query = '', base = '' } = {}) {
  await page.addInitScript(() => {
    window.__textDrawn = false;
    for (const name of ['fillText', 'strokeText']) {
      const orig = CanvasRenderingContext2D.prototype[name];
      CanvasRenderingContext2D.prototype[name] = function (...a) {
        window.__textDrawn = true;
        return orig.apply(this, a);
      };
    }
  });
  const response = await page.goto(`${base}${base ? 'tests/showcase/' : SHOWCASE}${query}`);
  expect(response.status(), 'the showcase page is served').toBe(200);
  await page.waitForSelector('html[data-ready="true"]', { timeout: 10000 });
}

export const clockState = (page) =>
  page.evaluate(() => {
    const c = window.showcase.clock;
    return { time: c.time, state: c.state, running: c.running, finished: c.finished, rate: c.rate };
  });

export const tid = (page, id) => page.locator(`[data-testid="${id}"]`);

/** Sets a range input the way a drag would: native value change plus an input event. */
export const setRange = (locator, value) =>
  locator.evaluate((el, v) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(el, String(v));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);

/** Rounded bounding boxes of the regions, rows and value cells of the page. */
export const boxes = (page) =>
  page.evaluate(() => {
    const out = {};
    const take = (key, el) => {
      const r = el.getBoundingClientRect();
      out[key] = [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 100) / 100);
    };
    document
      .querySelectorAll('[data-region]')
      .forEach((el) => take(`region:${el.dataset.region}`, el));
    document.querySelectorAll('[data-row]').forEach((el) => {
      take(`row:${el.dataset.row}`, el);
      for (const part of ['label', 'value', 'unit']) {
        const p = el.querySelector(`.${part}`);
        if (p) take(`row:${el.dataset.row}.${part}`, p);
      }
    });
    return out;
  });
