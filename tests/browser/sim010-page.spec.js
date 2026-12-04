import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, watch, tid } from './helpers.js';
import {
  DAY,
  SPAN,
  REGIONS,
  MODULE,
  openSim,
  clock,
  scrubTo,
  setSpeed,
  value,
  words,
} from './sim010-helpers.js';

for (const vp of VIEWPORTS) {
  test.describe(`SIM-010 page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('loads, plays to the end with no console errors or failed requests', async ({ page }) => {
      const problems = watch(page);
      await openSim(page);
      await setSpeed(page, 20);
      await scrubTo(page, 170 * DAY);
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.sim010.clock.finished, null, { timeout: 10000 });
      expect(problems).toEqual([]);
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
    });

    test('initial state: stopped at the start of the window of 2027', async ({ page }) => {
      await openSim(page);
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped', rate: 10 * DAY });
      await expect(value(page, 'date')).toHaveText(words(11, 11, 2026));
      await expect(value(page, 'opposition')).toHaveText(words(19, 2, 2027));
      await expect(tid(page, 'step')).toBeHidden();
      await expect(tid(page, 'lines-switch')).not.toBeChecked();
      await expect(tid(page, 'label-station1')).toBeHidden();
      await page.waitForTimeout(300);
      expect((await clock(page)).time).toBe(0);
    });

    test('draws Jupiter where it lies in the field, and says what the symbols are', async ({
      page,
    }) => {
      await openSim(page);
      await expect(tid(page, 'label-jupiter')).toBeVisible();
      await expect(tid(page, 'label-jupiter')).toHaveText(SK['sim010.label.jupiter']);
      await expect(tid(page, 'label-saturn')).toBeHidden();
      await expect(page.locator('[data-region="scale"]')).toContainText(SK['sim010.symbols']);
      await expect(page.locator('[data-region="explanation"]')).toContainText(
        SK['sim010.innerPlanets'],
      );
      await tid(page, 'opposition').selectOption({ label: words(27, 7, 2018) });
      await expect(tid(page, 'label-jupiter')).toBeHidden();
      await expect(tid(page, 'label-saturn')).toBeHidden();
    });

    test('names the marked instants with their dates, and links the page on the moons', async ({
      page,
    }) => {
      await openSim(page);
      await scrubTo(page, SPAN);
      for (const [kind, day, month] of [
        ['station1', 10, 1],
        ['opposition', 19, 2],
        ['station2', 1, 4],
      ]) {
        const date = SK['sim010.label.date']
          ?.replace('{day}', String(day))
          .replace('{month}', String(month))
          .replace('{year}', '2027');
        await expect(tid(page, `label-${kind}`).locator('span')).toHaveText([
          SK[`sim010.label.${kind}`],
          date,
        ]);
      }
      await expect(tid(page, 'link-moons')).toHaveAttribute('href', '../jupiter-moons/');
      await expect(tid(page, 'link-moons')).toHaveText(SK['sim010.link.moons']);
    });

    test('puts Saturn where the model has it, when it lies in the field', async ({ page }) => {
      await openSim(page);
      await tid(page, 'opposition').selectOption({ label: words(22, 5, 2016) });
      await scrubTo(page, 100 * DAY);
      await expect(tid(page, 'label-saturn')).toHaveText(SK['sim010.label.saturn']);
      const off = await page.evaluate(async () => {
        const lib = new URL('../../lib/', location.href).href;
        const { geocentricDirection } = await import(`${lib}physics/geocentric.js`);
        const { createSkyProjection } = await import(`${lib}render/retrograde-sky-scene.js`);
        const s = window.sim010.session.getState();
        const sky = document.querySelector('[data-testid="sky"]').getBoundingClientRect();
        const model = geocentricDirection('saturn', s.time);
        const at = createSkyProjection(s.field, sky).toScreen(model.longitude, model.latitude);
        const label = document.querySelector('[data-testid="label-saturn"]');
        const l = label.getBoundingClientRect();
        return [l.left + l.width / 2 - sky.left - at.x, l.top - sky.top - at.y];
      });
      expect(Math.abs(off[0])).toBeLessThan(1);
      // Below the globe.
      expect(off[1]).toBeGreaterThan(0);
      expect(off[1]).toBeLessThan(12);
    });

    test('has every part of the blueprint, in order, with its statements', async ({ page }) => {
      await openSim(page);
      const order = await page
        .locator('[data-region]')
        .evaluateAll((els) => els.map((e) => e.dataset.region));
      expect(order).toEqual(REGIONS);
      await expect(page.locator('h1')).toHaveText(SK['sim010.title']);
      await expect(page.locator('[data-region="kind"]')).toHaveText(SK['sim010.kind']);
      await expect(page.locator('[data-region="scale"]')).toContainText(SK['sim010.scale']);
      await expect(page.locator('[data-region="scale"]')).toContainText(SK['sim010.skyScale']);
      await expect(page.locator('[data-region="legend"]')).toHaveText(SK['sim010.legend']);
      await expect(tid(page, 'timescale')).toHaveText(
        SK['sim010.timescale']?.replace('{days}', '10'),
      );
      const explanation = page.locator('[data-region="explanation"]');
      for (const key of [
        'explain.what',
        'explain.geocentric',
        'explain.heliocentric',
        'explain.history',
        'accuracy',
        'frame',
      ]) {
        await expect(explanation).toContainText(SK[`sim010.${key}`]);
      }
      await expect(tid(page, 'link-models')).toHaveAttribute('href', '../geocentric-heliocentric/');
      await expect(tid(page, 'link-models')).toHaveText(SK['sim010.link.models']);
      await expect(explanation.locator('a[href^="https://"]')).toHaveCount(3);
    });

    test('lays out per the blueprint', async ({ page }) => {
      await openSim(page);
      const r = await page.evaluate(() => {
        const box = (e) => e.getBoundingClientRect().toJSON();
        const out = {};
        for (const e of document.querySelectorAll('[data-region]')) out[e.dataset.region] = box(e);
        out.top = box(document.querySelector('[data-testid="stage"]'));
        out.sky = box(document.querySelector('[data-testid="sky"]'));
        return out;
      });
      expect(Math.abs(r.top.width - r.top.height)).toBeLessThan(1);
      expect(Math.abs(r.sky.width / r.sky.height - 4 / 3)).toBeLessThan(0.01);
      if (vp.width >= 1024) {
        expect(r.sky.left).toBeGreaterThanOrEqual(r.top.right);
        expect(Math.abs(r.sky.top - r.top.top)).toBeLessThan(1);
        expect(r.panel.left).toBeGreaterThanOrEqual(r.playback.right - 0.5);
        expect(r.top.width).toBeGreaterThanOrEqual(300);
        for (const name of MODULE) expect(r[name].bottom, name).toBeLessThanOrEqual(vp.height);
      } else {
        expect(r.sky.top).toBeGreaterThanOrEqual(r.top.bottom);
        expect(r.playback.top).toBeGreaterThanOrEqual(r.sky.bottom);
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

    test('still fits with the step button of reduced motion, also in a wide font', async ({
      page,
    }) => {
      test.skip(vp.width < 1024, 'narrow windows scroll by design');
      await openSim(page, { reducedMotion: true });
      await expect(tid(page, 'step')).toBeVisible();
      for (const family of [null, "Verdana, 'DejaVu Sans', sans-serif"]) {
        if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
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
        expect(bottom, family ?? 'system font').toBeLessThanOrEqual(vp.height);
      }
    });

    test('keeps both views and the date labels in frame for every opposition', async ({ page }) => {
      await openSim(page);
      const result = await page.evaluate((span) => {
        const strays = [];
        const select = document.querySelector('[data-testid="opposition"]');
        const count = select.options.length;
        for (let index = 0; index < count; index++) {
          window.sim010.renderFrame({ index, offset: span }, 0, 60);
          const sky = document.querySelector('[data-testid="sky"]').getBoundingClientRect();
          const layout = window.sim010.skyLayout();
          for (const p of [...layout.forward.flat(), ...layout.backward]) {
            if (p.x < 0 || p.y < 0 || p.x > sky.width || p.y > sky.height) strays.push(index);
          }
          for (const name of ['sky-mars', 'station1', 'opposition', 'station2']) {
            const r = document.querySelector(`[data-testid="label-${name}"]`);
            const b = r.getBoundingClientRect();
            if (
              b.width === 0 ||
              b.left < sky.left - 0.5 ||
              b.right > sky.right + 0.5 ||
              b.top < sky.top - 0.5 ||
              b.bottom > sky.bottom + 0.5
            ) {
              strays.push(`${index} ${name}`);
            }
          }
          const top = document.querySelector('[data-testid="stage"]').getBoundingClientRect();
          const above = window.sim010.topLayout();
          for (const p of [above.earth, above.mars]) {
            if (p.x < 0 || p.y < 0 || p.x > top.width || p.y > top.height) strays.push(index);
          }
        }
        return { count, strays };
      }, SPAN);
      expect(result.count).toBe(118);
      expect(result.strays).toEqual([]);
    });

    test('puts the station labels beside their markers, the opposition above', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, SPAN);
      const gaps = await page.evaluate(() => {
        const sky = document.querySelector('[data-testid="sky"]').getBoundingClientRect();
        const { markers } = window.sim010.skyLayout();
        return Object.fromEntries(
          markers.map(({ kind, x, y }) => {
            const l = document
              .querySelector(`[data-testid="label-${kind}"]`)
              .getBoundingClientRect();
            const [left, top] = [l.left - sky.left, l.top - sky.top];
            return [
              kind,
              {
                leftOf: x - (left + l.width),
                rightOf: left - x,
                above: y - (top + l.height),
                offCentreY: Math.abs(top + l.height / 2 - y),
              },
            ];
          }),
        );
      });
      expect(gaps.station1.leftOf).toBeGreaterThan(0);
      expect(gaps.station1.offCentreY).toBeLessThan(1);
      expect(gaps.station2.rightOf).toBeGreaterThan(0);
      expect(gaps.station2.offCentreY).toBeLessThan(1);
      expect(gaps.opposition.above).toBeGreaterThan(0);
    });

    test('holds every label at one offset from what it names, over a run', async ({ page }) => {
      await openSim(page);
      const offsets = await page.evaluate((day) => {
        const seen = {};
        for (let d = 0; d <= 200; d += 2) {
          window.sim010.renderFrame({ offset: d * day }, 0, 60);
          const top = window.sim010.topLayout();
          const sky = window.sim010.skyLayout();
          const marker = (kind) => sky.markers.find((m) => m.kind === kind);
          const anchors = {
            sun: ['stage', top.sun],
            earth: ['stage', top.earth],
            mars: ['stage', top.mars],
            'sky-mars': ['sky', sky.mars],
            station1: ['sky', marker('station1')],
            opposition: ['sky', marker('opposition')],
            station2: ['sky', marker('station2')],
          };
          for (const [name, [view, anchor]] of Object.entries(anchors)) {
            if (!anchor) continue;
            const canvas = document.querySelector(`[data-testid="${view}"]`);
            const c = canvas.getBoundingClientRect();
            const l = document
              .querySelector(`[data-testid="label-${name}"]`)
              .getBoundingClientRect();
            const dx = l.left + l.width / 2 - c.left - anchor.x;
            const dy = l.top + l.height / 2 - c.top - anchor.y;
            (seen[name] ??= []).push([dx, dy]);
          }
        }
        return Object.fromEntries(
          Object.entries(seen).map(([name, all]) => [
            name,
            Math.max(
              ...[0, 1].map((i) => {
                const v = all.map((o) => o[i]);
                return Math.max(...v) - Math.min(...v);
              }),
            ),
          ]),
        );
      }, DAY);
      expect(Object.keys(offsets)).toHaveLength(7);
      for (const [name, spread] of Object.entries(offsets)) expect(spread, name).toBeLessThan(0.1);
    });
  });
}
