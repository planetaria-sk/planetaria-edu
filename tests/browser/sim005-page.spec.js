import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, watch, tid } from './helpers.js';
import {
  FONTS,
  MODULE,
  REGIONS,
  SYSTEMS,
  bottomOfModule,
  clashes,
  clock,
  openSim,
  scrubTo,
  select,
  useFont,
} from './sim005-helpers.js';

/** Height kept free for the wider fonts of another machine: CI's took 52 px more than these. */
const SPARE = 60;

for (const vp of VIEWPORTS) {
  test.describe(`SIM-005 page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('loads, shows every system and plays to the end with no errors', async ({ page }) => {
      const problems = watch(page);
      await openSim(page);
      for (const id of SYSTEMS) {
        await select(page, id);
        await scrubTo(page, 0.5);
      }
      await select(page, 'gj-1214-b');
      await scrubTo(page, 0.97);
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.sim005.clock.finished, null, { timeout: 10000 });
      expect(problems).toEqual([]);
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
    });

    test('starts stopped before the transit of Jupiter', async ({ page }) => {
      await openSim(page);
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped' });
      await expect(tid(page, 'system')).toHaveValue('jupiter');
      await page.waitForTimeout(200);
      expect((await clock(page)).time).toBe(0);
    });

    test('has every part in order, with its statements and sources', async ({ page }) => {
      await openSim(page);
      const order = await page
        .locator('[data-region]')
        .evaluateAll((els) => els.map((e) => e.dataset.region));
      expect(order).toEqual(REGIONS);
      await expect(page.locator('h1')).toHaveText(SK['sim005.title']);
      await expect(page).toHaveTitle(SK['sim005.title']);
      await expect(page.locator('[data-region="kind"]')).toHaveText(SK['sim005.kind']);
      const scale = page.locator('[data-region="scale"]');
      await expect(scale).toContainText(SK['sim005.scale']);
      await expect(scale).toContainText(SK['sim005.assumptions']);
      await expect(page.locator('[data-region="curve"]')).toContainText(SK['sim005.curve.heading']);
      await expect(page.locator('[data-region="curve"]')).toContainText(
        SK['sim005.curve.axis.common'],
      );
      await expect(page.locator('[data-region="curve"]')).toContainText(SK['sim005.axis.time']);
      await expect(page.locator('[data-region="panel"]')).toContainText(SK['sim005.panel.note']);
      const explanation = page.locator('[data-region="explanation"]');
      for (const key of ['what', 'depth', 'duration', 'marks', 'massive', 'chosen', 'real']) {
        await expect(explanation).toContainText(SK[`sim005.explain.${key}`]);
      }
      await expect(explanation.locator('a[href^="https://"]')).toHaveCount(9);
      await expect(tid(page, 'link-star-field')).toHaveAttribute('href', '../star-field-transits/');
      await expect(page.locator('img')).toHaveCount(0);
    });

    // SIM-005.1
    test('offers the planets in four labelled groups, the models named as not real', async ({
      page,
    }) => {
      await openSim(page);
      const groups = await tid(page, 'system')
        .locator('optgroup')
        .evaluateAll((all) => all.map((g) => [g.label, [...g.children].map((o) => o.value)]));
      expect(groups.map(([label]) => label)).toEqual(
        ['solar', 'real', 'exo', 'model'].map((g) => SK[`sim005.group.${g}`]),
      );
      expect(groups.flatMap(([, ids]) => ids)).toEqual(SYSTEMS);
      for (const id of ['model-moon', 'model-ring']) {
        await expect(tid(page, 'system').locator(`option[value="${id}"]`)).toContainText(
          /nie je skutočn/,
        );
        await select(page, id);
        await expect(tid(page, 'note')).toContainText(/nie skutočný objekt/);
      }
      await select(page, 'toi-1075-b');
      await expect(tid(page, 'note')).toContainText(/super-Zem/);
    });

    test('lays out the views, the controls and the explanation', async ({ page }) => {
      await openSim(page);
      const r = await page.evaluate(() => {
        const out = {};
        for (const e of document.querySelectorAll('[data-region]')) {
          out[e.dataset.region] = e.getBoundingClientRect().toJSON();
        }
        return out;
      });
      expect(r.curve.top).toBeGreaterThanOrEqual(r.stage.bottom - 0.5);
      if (vp.width >= 1024) {
        expect(r.side.left).toBeGreaterThanOrEqual(r.views.right - 0.5);
        for (const name of MODULE) expect(r[name].bottom, name).toBeLessThanOrEqual(vp.height);
        expect(r.explanation.width).toBeGreaterThan(r.views.width + r.side.width - 1);
      } else {
        expect(r.side.top).toBeGreaterThanOrEqual(r.views.bottom - 0.5);
        expect(r.panel.top).toBeGreaterThanOrEqual(r.controls.bottom - 0.5);
      }
      expect(r.explanation.top).toBeGreaterThanOrEqual(
        Math.max(r.views.bottom, r.side.bottom) - 0.5,
      );
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test('keeps the normal space between the buttons and the slider under them', async ({
      page,
    }) => {
      await openSim(page);
      const gap = await page.evaluate(() => {
        const box = (selector) => document.querySelector(selector).getBoundingClientRect();
        return box('.playback .slider').top - box('.playback-buttons').bottom;
      });
      expect(gap).toBeCloseTo(8, 0);
    });

    test('fits the wide windows in every system, with reduced motion and a wide font', async ({
      page,
    }) => {
      test.skip(vp.width < 1024, 'narrow windows scroll by design');
      for (const reducedMotion of [false, true]) {
        await openSim(page, { reducedMotion });
        for (const family of FONTS) {
          await useFont(page, family);
          for (const id of ['jupiter', 'earth-moon', 'model-ring', 'toi-1075-b']) {
            await select(page, id);
            expect(
              await bottomOfModule(page),
              `${id}, ${family ?? 'system font'}, ${reducedMotion}`,
            ).toBeLessThanOrEqual(vp.height - SPARE);
          }
        }
      }
    });

    // A font wider than any measured here: the module may use its spare height, no more.
    test('still fits the wide windows with every letter set apart', async ({ page }) => {
      test.skip(vp.width < 1024, 'narrow windows scroll by design');
      await openSim(page, { reducedMotion: true });
      await page.addStyleTag({ content: 'body, body * { letter-spacing: 0.04em; }' });
      for (const id of SYSTEMS) {
        await select(page, id);
        expect(await bottomOfModule(page), id).toBeLessThanOrEqual(vp.height);
      }
    });

    // PL-4.7: one offset from the thing named for the whole run of every system.
    test('holds every label at one offset from what it names, over every run', async ({ page }) => {
      await openSim(page);
      const result = await page.evaluate((systems) => {
        const CORNER = {
          aboveEnd: (a, w, h) => [a.x - 2 - w, a.y - 2 - h],
          above: (a, w, h) => [a.x - w / 2, a.y - a.radius - 2 - h],
          below: (a, w) => [a.x - w / 2, a.y + a.radius + 2],
        };
        const EXPECTED = { star: 'aboveEnd', planet: 'below', moon: 'above' };
        const out = [];
        let seen = 0;
        for (const system of systems) {
          for (let step = 0; step <= 20; step++) {
            window.sim005.renderFrame({ system, progress: step / 20 }, 0, 60);
            const c = document.querySelector('[data-testid="stage"]').getBoundingClientRect();
            for (const anchor of window.sim005.starLayout().labels) {
              const label = document.querySelector(`[data-testid="label-${anchor.name}"]`);
              const [w, h] = [label.offsetWidth, label.offsetHeight];
              if (anchor.side !== EXPECTED[anchor.name]) out.push(`${anchor.name} side`);
              let [x, y] = CORNER[anchor.side](anchor, w, h);
              x = Math.min(Math.max(x, 2), c.width - w - 2);
              y = Math.min(Math.max(y, 2), c.height - h - 2);
              const r = label.getBoundingClientRect();
              if (label.hidden || Math.abs(r.left - c.left - x) > 0.75) out.push(anchor.name);
              else if (Math.abs(r.top - c.top - y) > 0.75) out.push(anchor.name);
              seen++;
            }
          }
        }
        return { out: [...new Set(out)], seen };
      }, SYSTEMS);
      expect(result.out).toEqual([]);
      expect(result.seen).toBeGreaterThan(21 * 2 * 12);
    });

    test('lets no two words lie on each other in any system, ready and in the middle', async ({
      page,
    }) => {
      await openSim(page);
      for (const family of FONTS) {
        await useFont(page, family);
        for (const id of SYSTEMS) {
          await select(page, id);
          const words = '.body-label, .tick, .axis';
          expect(await clashes(page, words), `${id}, ready, ${family}`).toEqual([]);
        }
        await select(page, 'earth-moon');
        await tid(page, 'zoom-switch').check();
        expect(await clashes(page, '.tick, .axis'), `enlarged, ${family}`).toEqual([]);
      }
    });

    test('keeps every word of a view inside it', async ({ page }) => {
      await openSim(page);
      for (const family of FONTS) {
        await useFont(page, family);
        for (const id of SYSTEMS) {
          await select(page, id);
          const out = await page.evaluate(() => {
            const bad = [];
            for (const box of document.querySelectorAll('.view-box')) {
              const b = box.getBoundingClientRect();
              for (const e of box.querySelectorAll('.body-label, .tick, .axis')) {
                if (!e.checkVisibility({ visibilityProperty: true })) continue;
                const r = e.getBoundingClientRect();
                const inside =
                  r.left >= b.left - 0.5 &&
                  r.right <= b.right + 0.5 &&
                  r.top >= b.top - 0.5 &&
                  r.bottom <= b.bottom + 0.5;
                if (!inside) bad.push(e.textContent);
              }
            }
            return bad;
          });
          expect(out, `${id}, ${family}`).toEqual([]);
        }
      }
    });
  });
}
