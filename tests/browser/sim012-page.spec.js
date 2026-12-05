import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, watch, tid } from './helpers.js';
import {
  MEGAYEAR,
  REGIONS,
  MODULE,
  openSim,
  clock,
  scrubTo,
  setDark,
  setDistance,
  setSpeed,
} from './sim012-helpers.js';

for (const vp of VIEWPORTS) {
  test.describe(`SIM-012 page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('loads, plays to the end with no console errors or failed requests', async ({ page }) => {
      const problems = watch(page);
      await openSim(page);
      await setSpeed(page, 100);
      await scrubTo(page, 1900 * MEGAYEAR);
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.sim012.clock.finished, null, { timeout: 10000 });
      await setDark(page, 0);
      await setDistance(page, 3);
      expect(problems).toEqual([]);
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
    });

    test('initial state: stopped at the start, the documented amount', async ({ page }) => {
      await openSim(page);
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped' });
      await expect(tid(page, 'dark')).toHaveValue('1');
      await expect(tid(page, 'distance')).toHaveValue('20');
      await page.waitForTimeout(200);
      expect((await clock(page)).time).toBe(0);
    });

    test('has every part of the blueprint, in order, with its statements', async ({ page }) => {
      await openSim(page);
      const order = await page
        .locator('[data-region]')
        .evaluateAll((els) => els.map((e) => e.dataset.region));
      expect(order).toEqual(REGIONS);
      await expect(page.locator('h1')).toHaveText(SK['sim012.title']);
      await expect(page).toHaveTitle(SK['sim012.title']);
      await expect(page.locator('[data-region="kind"]')).toHaveText(SK['sim012.kind']);
      await expect(page.locator('[data-region="scale"]')).toContainText(SK['sim012.scale']);
      await expect(page.locator('[data-region="scale"]')).toContainText(SK['sim012.assumptions']);
      await expect(page.locator('[data-region="view-chart"]')).toContainText(SK['sim012.legend']);
      await expect(page.locator('[data-region="view-chart"]')).toContainText(SK['sim012.axis.r']);
      await expect(page.locator('[data-region="view-chart"]')).toContainText(SK['sim012.axis.v']);
      await expect(page.locator('[data-region="view-galaxy"]')).toContainText(
        SK['sim012.galaxy.note'],
      );
      await expect(page.locator('[data-region="view-solar"]')).toContainText(
        SK['sim012.solar.note'],
      );
      await expect(page.locator('[data-region="dark"]')).toContainText(SK['sim012.dark.mark']);
      await expect(tid(page, 'label-fit')).toHaveText(SK['sim012.curve.fit']);
      const explanation = page.locator('[data-region="explanation"]');
      for (const key of ['what', 'history', 'evidence', 'unknown', 'model', 'fit']) {
        await expect(explanation).toContainText(SK[`sim012.explain.${key}`]);
      }
      await expect(explanation.locator('a[href^="https://"]')).toHaveCount(7);
      await expect(page.locator('img')).toHaveCount(0);
    });

    test('lays out per the blueprint', async ({ page }) => {
      await openSim(page);
      const r = await page.evaluate(() => {
        const out = {};
        for (const e of document.querySelectorAll('[data-region]')) {
          out[e.dataset.region] = e.getBoundingClientRect().toJSON();
        }
        return out;
      });
      if (vp.width >= 1024) {
        expect(r['view-galaxy'].left).toBeGreaterThanOrEqual(r['view-chart'].right - 0.5);
        expect(r['view-solar'].top).toBeGreaterThanOrEqual(r['view-chart'].bottom - 0.5);
      } else {
        expect(r['view-galaxy'].top).toBeGreaterThanOrEqual(r['view-chart'].bottom - 0.5);
        expect(r['view-solar'].top).toBeGreaterThanOrEqual(r['view-galaxy'].bottom - 0.5);
      }
      if (vp.width >= 1024) {
        expect(r.dark.left).toBeGreaterThanOrEqual(r.stage.right - 0.5);
        for (const name of MODULE) expect(r[name].bottom, name).toBeLessThanOrEqual(vp.height);
      } else {
        expect(r.dark.top).toBeGreaterThanOrEqual(r.stage.bottom - 0.5);
        expect(r.panel.top).toBeGreaterThanOrEqual(r.controls.bottom - 0.5);
      }
      for (const name of MODULE.filter((n) => n !== 'speed')) {
        expect(r.explanation.top, name).toBeGreaterThanOrEqual(r[name].bottom - 0.5);
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    // Owner, 2026-12-04: the time scale slider does not stand on the row of buttons above it.
    test('keeps the normal space between the buttons and the time scale slider', async ({
      page,
    }) => {
      test.skip(vp.width < 1024, 'narrower windows take the wider spacing of the shared kit');
      await openSim(page);
      const gap = await page.evaluate(() => {
        const box = (selector) => document.querySelector(selector).getBoundingClientRect();
        return box('[data-region="speed"]').top - box('.playback-buttons').bottom;
      });
      expect(gap).toBeCloseTo(8, 0);
    });

    test('still fits with reduced motion and in a wide font', async ({ page }) => {
      test.skip(vp.width < 1024, 'narrow windows scroll by design');
      for (const reducedMotion of [false, true]) {
        await openSim(page, { reducedMotion });
        for (const family of [null, "Verdana, 'DejaVu Sans', sans-serif"]) {
          if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
          for (const amount of [0, 2]) {
            await setDark(page, amount);
            await page.evaluate(() => window.scrollTo(0, 0));
            const bottom = await page.evaluate(
              (names) =>
                Math.max(
                  ...names.map(
                    (n) =>
                      document.querySelector(`[data-region="${n}"]`).getBoundingClientRect().bottom,
                  ),
                ),
              MODULE,
            );
            expect(bottom, `${family ?? 'system font'} ${reducedMotion}`).toBeLessThanOrEqual(
              vp.height,
            );
          }
        }
      }
    });

    // PL-4.7: one offset from the thing named, whatever the time and the amount; a label may
    // slide along an edge of its view only where the offset would leave it.
    test('holds every label at one offset from what it names, over a run', async ({ page }) => {
      await openSim(page);
      const result = await page.evaluate((year) => {
        const out = [];
        const seen = new Set();
        const CORNER = {
          above: (a, w, h) => [a.x - w / 2, a.y - a.radius - 2 - h],
          below: (a, w) => [a.x - w / 2, a.y + a.radius + 2],
          right: (a, w, h) => [a.x + a.radius + 2, a.y - h / 2],
          upperRight: (a, w, h) => [a.x + a.radius + 2, a.y - a.radius - h + 3],
          lowerRight: (a) => [a.x + a.radius + 2, a.y + a.radius],
        };
        for (let step = 0; step <= 40; step++) {
          window.sim012.renderFrame(
            { offset: step * 50 * year, amount: step / 20, distance: 1 + (step % 30) },
            0,
            60,
          );
          for (const [prefix, canvas, layout] of [
            ['', 'stage', window.sim012.chartLayout()],
            ['galaxy-', 'galaxy', window.sim012.galaxyLayout()],
            ['planet-', 'solar', window.sim012.solarLayout()],
          ]) {
            const c = document.querySelector(`[data-testid="${canvas}"]`).getBoundingClientRect();
            for (const anchor of layout.labels) {
              const label = document.querySelector(`[data-testid="label-${prefix}${anchor.name}"]`);
              const [w, h] = [label.offsetWidth, label.offsetHeight];
              let [x, y] = CORNER[anchor.side](anchor, w, h);
              x = Math.min(Math.max(x, 2), c.width - w - 2);
              y = Math.min(Math.max(y, 2), c.height - h - 2);
              const r = label.getBoundingClientRect();
              if (label.hidden || Math.abs(r.left - c.left - x) > 0.75) out.push(anchor.name);
              else if (Math.abs(r.top - c.top - y) > 0.75) out.push(anchor.name);
              seen.add(prefix + anchor.name);
            }
          }
        }
        return { out, seen: seen.size };
      }, MEGAYEAR);
      expect(result).toEqual({ out: [], seen: 13 });
    });

    test('keeps the names of the curves clear of each other and of the axes', async ({ page }) => {
      await openSim(page);
      const clashes = await page.evaluate(() => {
        const out = [];
        const box = (e) => [e.textContent, e.getBoundingClientRect()];
        for (let step = 0; step <= 40; step++) {
          window.sim012.renderFrame({ offset: 0, amount: step / 20 }, 0, 60);
          const names = ['disc', 'halo', 'total', 'fit']
            .map((name) => document.querySelector(`[data-testid="label-${name}"]`))
            .filter((e) => !e.hidden)
            .map(box);
          const axes = [...document.querySelectorAll('.view-chart .axis, .view-chart .tick')];
          const all = [...names, ...axes.map(box)];
          names.forEach(([a, r], i) => {
            for (const [b, q] of all.slice(i + 1)) {
              const apart =
                r.right <= q.left || q.right <= r.left || r.bottom <= q.top || q.bottom <= r.top;
              if (!apart) out.push(`${step * 5} %: ${a} on ${b}`);
            }
          });
        }
        return out;
      });
      expect(clashes).toEqual([]);
    });

    test('keeps the names of the planets clear of each other', async ({ page }) => {
      await openSim(page);
      const clashes = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll('[data-testid^="label-planet-"]')].map((e) => [
          e.textContent,
          e.getBoundingClientRect(),
        ]);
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
      expect(clashes).toEqual([]);
    });

    // A curve may pass behind the name of the published fit, so the name carries its own ground.
    test('keeps the name of the published fit readable over a curve', async ({ page }) => {
      await openSim(page);
      const ground = await tid(page, 'label-fit').evaluate(
        (e) => getComputedStyle(e).backgroundColor,
      );
      expect(ground).not.toBe('rgba(0, 0, 0, 0)');
    });
  });
}
