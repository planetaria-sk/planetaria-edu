import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, watch, tid } from './helpers.js';
import {
  BODY_LABELS,
  DAY,
  MODULE,
  PRESETS,
  REGIONS,
  choose,
  clashes,
  clock,
  openSim,
  scrubTo,
  setDistance,
  setPeriod,
  setSpeed,
} from './sim007-helpers.js';

const bottomOf = (page, names) =>
  page.evaluate(
    (list) =>
      Math.max(
        ...list.map(
          (n) => document.querySelector(`[data-region="${n}"]`).getBoundingClientRect().bottom,
        ),
      ),
    names,
  );

for (const vp of VIEWPORTS) {
  test.describe(`SIM-007 page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('loads, plays to the end with no console errors or failed requests', async ({ page }) => {
      const problems = watch(page);
      await openSim(page);
      await setSpeed(page, 10);
      await scrubTo(page, 110 * DAY);
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.sim007.clock.finished, null, { timeout: 10000 });
      for (const preset of PRESETS) await choose(page, preset);
      expect(problems).toEqual([]);
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
    });

    test('initial state: stopped at the start, two stars equally bright on average', async ({
      page,
    }) => {
      await openSim(page);
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped', end: 120 * DAY });
      await expect(tid(page, 'preset')).toHaveValue('flux');
      await expect(tid(page, 'period-a')).toHaveValue('5');
      await expect(tid(page, 'period-b')).toHaveValue('30');
      await page.waitForTimeout(200);
      expect((await clock(page)).time).toBe(0);
    });

    test('has every part, in order, with its statements', async ({ page }) => {
      await openSim(page);
      const order = await page
        .locator('[data-region]')
        .evaluateAll((els) => els.map((e) => e.dataset.region));
      expect(order).toEqual(REGIONS);
      await expect(page.locator('h1')).toHaveText(SK['sim007.title']);
      await expect(page).toHaveTitle(SK['sim007.title']);
      await expect(page.locator('[data-region="kind"]')).toHaveText(SK['sim007.kind']);
      await expect(page.locator('[data-region="scale"]')).toContainText(SK['sim007.scale']);
      await expect(page.locator('[data-region="scale"]')).toContainText(SK['sim007.assumptions']);
      await expect(page.locator('[data-region="view-sky"]')).toContainText(SK['sim007.sky.note']);
      await expect(page.locator('[data-region="view-space"]')).toContainText(
        SK['sim007.space.note'],
      );
      await expect(page.locator('[data-region="view-chart"]')).toContainText(SK['sim007.chart.y']);
      await expect(page.locator('[data-region="view-chart"]')).toContainText(
        SK['sim007.chart.legend'],
      );
      const explanation = page.locator('[data-region="explanation"]');
      for (const key of [
        'faint',
        'period',
        'law',
        'calibration',
        'shape',
        'extinction',
        'leavitt',
        'hubble',
      ]) {
        await expect(explanation).toContainText(SK[`sim007.explain.${key}`]);
      }
      // The distance of the measured star comes from the model that draws the picture.
      await expect(explanation).toContainText(/RS Puppis[\s\S]*1\s7[78]\d\s?pc/);
      await expect(explanation.locator('a[href^="https://"]')).toHaveCount(9);
      await expect(page.locator('img')).toHaveCount(0);
    });

    test('lays out in several views', async ({ page }) => {
      await openSim(page);
      const r = await page.evaluate(() => {
        const out = {};
        for (const e of document.querySelectorAll('[data-region]')) {
          out[e.dataset.region] = e.getBoundingClientRect().toJSON();
        }
        return out;
      });
      if (vp.width >= 600) {
        expect(r['view-space'].left).toBeGreaterThanOrEqual(r['view-sky'].right - 0.5);
        expect(r['view-space'].top).toBeCloseTo(r['view-sky'].top, 0);
      } else {
        expect(r['view-space'].top).toBeGreaterThanOrEqual(r['view-sky'].bottom - 0.5);
      }
      expect(r['view-chart'].top).toBeGreaterThanOrEqual(r['view-space'].bottom - 0.5);
      if (vp.width >= 1024) {
        expect(r.preset.left).toBeGreaterThanOrEqual(r.stage.right - 0.5);
        for (const name of MODULE) expect(r[name].bottom, name).toBeLessThanOrEqual(vp.height);
      } else {
        expect(r.preset.top).toBeGreaterThanOrEqual(r.stage.bottom - 0.5);
      }
      for (const name of MODULE.filter((n) => n !== 'speed')) {
        expect(r.explanation.top, name).toBeGreaterThanOrEqual(r[name].bottom - 0.5);
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test('keeps the normal space between control groups', async ({ page }) => {
      test.skip(vp.width < 1024, 'narrower windows take the wider spacing of the shared kit');
      for (const reducedMotion of [false, true]) {
        await openSim(page, { reducedMotion });
        const gaps = await page.evaluate(() => {
          const box = (selector) => document.querySelector(selector).getBoundingClientRect();
          const gap = (upper, lower) => Math.round(box(lower).top - box(upper).bottom);
          return {
            presetToSliders: gap('[data-region="preset"]', '[data-region="sliders"]'),
            slidersToPlayback: gap('[data-region="sliders"]', '[data-region="playback"]'),
            buttonsToSpeed: gap('.playback-buttons', '[data-region="speed"]'),
            speedToTime: gap('[data-region="speed"]', '[data-region="speed"] + .slider'),
            playbackToControls: gap('[data-region="playback"]', '[data-region="controls"]'),
          };
        });
        for (const [name, gap] of Object.entries(gaps)) {
          expect(gap, `${name} ${reducedMotion}`).toBeGreaterThanOrEqual(8);
          expect(gap, `${name} ${reducedMotion}`).toBeLessThanOrEqual(9);
        }
      }
    });

    test('still fits with reduced motion and in a wide font', async ({ page }) => {
      test.skip(vp.width < 1024, 'narrow windows scroll by design');
      for (const reducedMotion of [false, true]) {
        await openSim(page, { reducedMotion });
        for (const family of [null, "Verdana, 'DejaVu Sans', sans-serif"]) {
          if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
          for (const preset of ['flux', 'tenfold']) {
            await choose(page, preset);
            // The widest settings: both periods outside the sample and a widened axis.
            if (preset === 'tenfold') {
              await setPeriod(page, 'a', 2);
              await setPeriod(page, 'b', 60);
              await setDistance(page, 'b', 20000);
            }
            await page.evaluate(() => window.scrollTo(0, 0));
            expect(
              await bottomOf(page, MODULE),
              `${family ?? 'system font'} ${reducedMotion} ${preset}`,
            ).toBeLessThanOrEqual(vp.height);
          }
        }
      }
    });

    test('in a wide font no label, button or readout breaks out of its box', async ({ page }) => {
      await openSim(page);
      await page.addStyleTag({
        content: ":root { --font-body: Verdana, 'DejaVu Sans', sans-serif; }",
      });
      await choose(page, 'equal');
      await choose(page, 'flux');
      const broken = await page.evaluate(() => {
        const out = [];
        const lines = (e) => {
          const range = document.createRange();
          range.selectNodeContents(e);
          return new Set([...range.getClientRects()].map((r) => Math.round(r.top / 4))).size;
        };
        for (const e of document.querySelectorAll(
          '.playback-buttons button, .stars label, .stars .slider-readout .value, [data-row] th',
        )) {
          if (lines(e) > 1) out.push(`${e.textContent}: wraps`);
          if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0) {
            out.push(`${e.textContent}: too wide`);
          }
        }
        return out;
      });
      expect(broken).toEqual([]);
      expect(await clashes(page)).toEqual([]);
    });

    test('no two labels lie on each other in the ready state', async ({ page }) => {
      await openSim(page);
      expect(await clashes(page)).toEqual([]);
    });

    test('keeps every label inside its view, over a run and at the extremes', async ({ page }) => {
      await openSim(page);
      const outside = await page.evaluate((day) => {
        const out = [];
        const extremes = { periodA: 2, distanceA: 500, periodB: 60, distanceB: 20000 };
        for (const parameters of [{ preset: 'flux' }, { preset: 'tenfold' }, extremes]) {
          for (let days = 0; days <= 120; days += 3.7) {
            window.sim007.renderFrame({ ...parameters, time: days * day }, 0, 60);
            for (const e of document.querySelectorAll('.view-box .body-label, .view-box .tick')) {
              if (!e.checkVisibility()) continue;
              const r = e.getBoundingClientRect();
              const c = e.closest('.view-box').getBoundingClientRect();
              if (
                r.left < c.left - 0.5 ||
                r.right > c.right + 0.5 ||
                r.top < c.top - 0.5 ||
                r.bottom > c.bottom + 0.5
              ) {
                out.push(`${e.dataset.testid ?? e.textContent} at ${days}`);
              }
            }
          }
        }
        return out;
      }, DAY);
      expect(outside).toEqual([]);
    });

    // PL-4.7: one offset from the thing named; a label may slide along an edge of its view only
    // where the offset would leave it.
    test('holds every label at one offset from what it names, over a run', async ({ page }) => {
      await openSim(page);
      const result = await page.evaluate((day) => {
        const out = [];
        const seen = new Set();
        const CORNER = {
          above: (a, w, h) => [a.x - w / 2, a.y - a.radius - 2 - h],
          below: (a, w) => [a.x - w / 2, a.y + a.radius + 2],
        };
        for (let step = 0; step <= 40; step++) {
          window.sim007.renderFrame(
            { time: step * 3 * day, distanceB: 500 + step * 400, periodB: 2 + step },
            0,
            60,
          );
          for (const [prefix, canvas, layout] of [
            ['sky', 'stage', window.sim007.skyLayout()],
            ['space', 'space', window.sim007.distanceLayout()],
            ['chart', 'chart', window.sim007.chartLayout()],
          ]) {
            const c = document.querySelector(`[data-testid="${canvas}"]`).getBoundingClientRect();
            for (const anchor of layout.labels) {
              const name = `${prefix}-${anchor.name}`;
              const label = document.querySelector(`[data-testid="label-${name}"]`);
              const [w, h] = [label.offsetWidth, label.offsetHeight];
              let [x, y] = CORNER[anchor.side](anchor, w, h);
              x = Math.min(Math.max(x, 2), c.width - w - 2);
              y = Math.min(Math.max(y, 2), c.height - h - 2);
              const r = label.getBoundingClientRect();
              if (label.hidden || Math.abs(r.left - c.left - x) > 0.75) out.push(name);
              else if (Math.abs(r.top - c.top - y) > 0.75) out.push(name);
              seen.add(name);
            }
          }
        }
        return { out, seen: [...seen] };
      }, DAY);
      expect(result).toEqual({ out: [], seen: BODY_LABELS });
    });
  });
}
