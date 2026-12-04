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
  survey,
  text,
  CANVASES,
  shownRegions,
  FONTS,
  below,
  useFont,
} from './sim009-helpers.js';

const bottomOfModule = (page) =>
  page.evaluate(
    (names) =>
      Math.max(
        ...names.map(
          (n) => document.querySelector(`[data-region="${n}"]`).getBoundingClientRect().bottom,
        ),
      ),
    MODULE,
  );

for (const vp of VIEWPORTS) {
  test.describe(`SIM-009 page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('loads, plays to the end with no console errors or failed requests', async ({ page }) => {
      const problems = watch(page);
      await openSim(page);
      await setSpeed(page, 40);
      await scrubTo(page, 280 * DAY);
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.sim009.clock.finished, null, { timeout: 10000 });
      expect(problems).toEqual([]);
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
    });

    test('initial state: stopped at day 0, both models, no trace, 10 days a second', async ({
      page,
    }) => {
      await openSim(page);
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped', rate: 10 * DAY });
      await expect(tid(page, 'step')).toBeHidden();
      await expect(tid(page, 'trace-switch')).not.toBeChecked();
      await expect(tid(page, 'show')).toHaveValue('both');
      await expect(tid(page, 'label-sky-helio-station1')).toBeHidden();
      await expect(tid(page, 'label-sky-geo-station1')).toBeHidden();
      await page.waitForTimeout(300);
      expect((await clock(page)).time).toBe(0);
    });

    test('has every part of the blueprint, in order, with its statements', async ({ page }) => {
      await openSim(page);
      expect(await shownRegions(page)).toEqual(REGIONS);
      await expect(page).toHaveTitle(text('title'));
      await expect(page.locator('h1')).toHaveText(text('title'));
      await expect(page.locator('[data-region="kind"]')).toHaveText(text('kind'));
      await expect(page.locator('[data-region="scale"]')).toHaveText(text('scale.mars'));
      await expect(page.locator('[data-region="real"]')).toContainText(text('ellipses'));
      await expect(tid(page, 'link-real')).toHaveAttribute('href', '../mars-retrograde-motion/');
      await expect(tid(page, 'link-real')).toHaveText(text('link.real'));
      await expect(page.locator('[data-region="view-helio"] h2')).toHaveText(text('view.helio'));
      await expect(page.locator('[data-region="view-geo"] h2')).toHaveText(text('view.geo'));
      for (const model of ['helio', 'geo']) {
        await expect(page.locator(`[data-region="sky-${model}"] h3`)).toHaveText(text('view.sky'));
        await expect(tid(page, `label-sky-${model}-mars`)).toHaveText(text('label.mars'));
      }
      const legend = page.locator('[data-region="legend"]');
      await expect(legend).toContainText(text('legend'));
      await expect(legend).toContainText(text('sky.note'));
      await expect(tid(page, 'timescale')).toHaveText(text('timescale')?.replace('{days}', '10'));
      for (const name of ['sun', 'earth', 'mars']) {
        await expect(tid(page, `label-helio-${name}`)).toHaveText(text(`label.${name}`));
      }
      for (const name of ['earth', 'sun', 'mars', 'epicycle', 'deferent']) {
        await expect(tid(page, `label-geo-${name}`)).toHaveText(text(`label.${name}`));
      }
      const explanation = page.locator('[data-region="explanation"]');
      for (const key of ['what', 'geocentric', 'copernicus', 'same']) {
        await expect(explanation).toContainText(text(`explain.${key}`));
      }
      await expect(explanation.locator('a[href^="https://"]:visible')).toHaveCount(3);
      for (const canvas of CANVASES) {
        await expect(tid(page, canvas)).toHaveAttribute('role', 'img');
        await expect(tid(page, canvas)).toHaveAttribute('aria-label', /\p{L}/u);
      }
    });

    test('names the marked instants once they are reached', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, SPAN);
      for (const model of ['helio', 'geo']) {
        for (const kind of ['station1', 'opposition', 'station2']) {
          const label = tid(page, `label-sky-${model}-${kind}`);
          await expect(label).toHaveText(SK[`sim009.label.${kind}`]);
          await expect(label).toBeVisible();
        }
      }
    });

    const geometry = (page) =>
      page.evaluate((ids) => {
        const box = (e) => e.getBoundingClientRect().toJSON();
        const out = {};
        for (const e of document.querySelectorAll('[data-region]')) out[e.dataset.region] = box(e);
        for (const id of ids) out[id] = box(document.querySelector(`[data-testid="${id}"]`));
        out.body = box(document.querySelector('.sim-body'));
        return out;
      }, CANVASES);

    // A15: three columns on wide windows, one column below.
    test('lays out each model with its own sky, the controls beside or below', async ({ page }) => {
      await openSim(page);
      const r = await geometry(page);
      for (const [view, sky, canvas, chart] of [
        ['view-helio', 'sky-helio', r.stage, r['sky-helio']],
        ['view-geo', 'sky-geo', r.geo, r['sky-geo']],
      ]) {
        expect(Math.abs(canvas.width - canvas.height), view).toBeLessThan(1);
        expect(chart.top, sky).toBeGreaterThanOrEqual(canvas.bottom);
        expect(Math.abs(chart.left - canvas.left), sky).toBeLessThan(1);
        expect(Math.abs(chart.width - canvas.width), sky).toBeLessThan(1);
        expect(chart.height, sky).toBeGreaterThanOrEqual(vp.width >= 1024 ? 290 : 190);
      }
      expect(Math.abs(r.geo.width - r.stage.width)).toBeLessThan(1);
      if (vp.width >= 1024) {
        expect(r['view-geo'].left).toBeGreaterThanOrEqual(r['view-helio'].right);
        expect(r.side.left).toBeGreaterThanOrEqual(r['view-geo'].right);
        for (const name of ['view-geo', 'side']) {
          expect(Math.abs(r[name].top - r['view-helio'].top), name).toBeLessThan(1);
        }
        // The right column of the published single-picture pages is at least this wide.
        expect(r.side.width).toBeGreaterThanOrEqual(399);
        expect(r.stage.width).toBeGreaterThanOrEqual(vp.width >= 1440 ? 380 : 250);
        for (const name of MODULE) expect(r[name].bottom, name).toBeLessThanOrEqual(vp.height);
      } else {
        expect(r['view-geo'].top).toBeGreaterThanOrEqual(r['view-helio'].bottom);
        expect(r.side.top).toBeGreaterThanOrEqual(r['view-geo'].bottom);
        expect(r.panel.top).toBeGreaterThanOrEqual(r.controls.bottom);
      }
      for (const name of ['view-helio', 'view-geo', 'side']) {
        expect(r.explanation.top, name).toBeGreaterThanOrEqual(r[name].bottom);
      }
      expect(Math.abs(r.explanation.width - r.body.width)).toBeLessThan(1);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test('sets the columns and the explanation apart as the published pages do', async ({
      page,
    }) => {
      await openSim(page);
      for (const name of ['view-helio', 'view-geo', 'side', 'explanation']) {
        const look = await page.locator(`[data-region="${name}"]`).evaluate((e) => {
          const s = getComputedStyle(e);
          return [s.borderTopWidth, s.borderTopStyle, s.backgroundColor];
        });
        expect(look, name).toEqual(['1px', 'solid', 'rgb(23, 34, 54)']);
      }
    });

    test('fits the wide windows in a wide font too, with and without reduced motion', async ({
      page,
    }) => {
      test.skip(vp.width < 1024, 'narrow windows scroll by design');
      for (const reducedMotion of [false, true]) {
        for (const family of FONTS) {
          await openSim(page, { reducedMotion });
          await useFont(page, family);
          const low = await below(page, MODULE, vp.height);
          expect(low, `reduced motion ${reducedMotion}, ${family ?? 'system font'}`).toEqual([]);
          const stage = await tid(page, 'stage').boundingBox();
          expect(stage.width).toBeGreaterThanOrEqual(vp.width >= 1440 ? 380 : 250);
        }
      }
    });

    test('keeps the labels of the sliders on one line', async ({ page }) => {
      await openSim(page);
      for (const id of ['speed', 'scrub']) {
        const lines = await page
          .locator(`label[for="${id}"]`)
          .evaluate((e) => e.getClientRects().length && e.offsetHeight < 30);
        expect(lines, id).toBe(true);
      }
    });

    test('keeps the words of the charts whole and apart, also in a wide font', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, SPAN);
      for (const family of [null, "Verdana, 'DejaVu Sans', sans-serif"]) {
        if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
        const faults = await page.evaluate(() => {
          window.sim009.renderFrame({ offset: 300 * 86400 }, 0, 60);
          const found = [];
          for (const model of ['helio', 'geo']) {
            const view = document.querySelector(`[data-testid="sky-${model}"]`).parentElement;
            const c = view.getBoundingClientRect();
            const words = [...view.querySelectorAll('.axis, .body-label:not([hidden]), .tick')];
            const boxes = words.map((e) => [e.textContent, e.getBoundingClientRect()]);
            for (const [i, [name, a]] of boxes.entries()) {
              if (a.left < c.left - 0.5 || a.right > c.right + 0.5) found.push(`cut: ${name}`);
              for (const [other, b] of boxes.slice(i + 1)) {
                const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                const down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                if (across > 0.5 && down > 0.5) found.push(`${model}: ${name} on ${other}`);
              }
            }
          }
          return found;
        });
        expect(faults, family ?? 'system font').toEqual([]);
      }
    });

    test('moves the two charts of the sky identically', async ({ page }) => {
      await openSim(page);
      for (const days of [0, 90, 150, 260]) {
        const [helio, geo] = await page.evaluate((offset) => {
          window.sim009.renderFrame({ offset, labels: false }, 0, 60);
          return ['sky-helio', 'sky-geo'].map((id) =>
            document.querySelector(`[data-testid="${id}"]`).toDataURL(),
          );
        }, days * DAY);
        expect(geo, `${days}`).toBe(helio);
      }
    });

    test('still fits with the step button of reduced motion, also in a wide font', async ({
      page,
    }) => {
      test.skip(vp.width < 1024, 'narrow windows scroll by design');
      await openSim(page, { reducedMotion: true });
      await expect(tid(page, 'step')).toBeVisible();
      for (const family of [null, "Verdana, 'DejaVu Sans', sans-serif"]) {
        if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
        expect(await bottomOfModule(page), family ?? 'system font').toBeLessThanOrEqual(vp.height);
      }
    });

    test('keeps every body, trace and label in frame, each label at one offset', async ({
      page,
    }) => {
      await openSim(page);
      const strays = [];
      const seen = new Map();
      for (let days = 0; days <= 300; days += 3) {
        const result = await survey(page, days, { trace: true });
        strays.push(...result.strays.map((s) => `${days} ${s}`));
        for (const [name, offset] of Object.entries(result.offsets)) {
          seen.set(name, [...(seen.get(name) ?? []), offset]);
        }
      }
      expect(strays).toEqual([]);
      expect(seen.size).toBe(16);
      for (const [name, offsets] of seen) {
        for (const i of [0, 1]) {
          const along = offsets.map((o) => o[i]);
          expect(Math.max(...along) - Math.min(...along), name).toBeLessThan(0.1);
        }
      }
    });

    test('grows the column of one model alone, its sky with it (SIM-009.7)', async ({ page }) => {
      await openSim(page);
      const paired = await geometry(page);
      for (const [choice, kept, gone, sky] of [
        ['helio', 'stage', 'geo', 'sky-helio'],
        ['geo', 'geo', 'stage', 'sky-geo'],
      ]) {
        await tid(page, 'show').selectOption(choice);
        await expect(tid(page, gone)).toBeHidden();
        await expect(tid(page, `sky-${choice === 'helio' ? 'geo' : 'helio'}`)).toBeHidden();
        const r = await geometry(page);
        expect(Math.abs(r[sky].width - r[kept].width)).toBeLessThan(1);
        if (vp.width >= 1024) {
          const both = paired['view-geo'].right - paired['view-helio'].left;
          expect(Math.abs(r[`view-${choice}`].width - both)).toBeLessThan(1);
          for (const part of ['left', 'top', 'width']) {
            expect(Math.abs(r.side[part] - paired.side[part]), part).toBeLessThan(1);
          }
          const across = (b) => Math.min(b.width, b.height);
          expect(across(r[kept])).toBeGreaterThan(across(paired.stage) * 1.2);
          for (const name of ['side', 'panel', `view-${choice}`]) {
            expect(r[name].bottom, name).toBeLessThanOrEqual(vp.height);
          }
        }
        for (const days of [0, 150, 300]) {
          expect((await survey(page, days, { shown: choice, trace: true })).strays).toEqual([]);
        }
      }
      await tid(page, 'show').selectOption('both');
      await expect(tid(page, 'stage')).toBeVisible();
      await expect(tid(page, 'geo')).toBeVisible();
      expect(Math.abs((await geometry(page)).stage.width - paired.stage.width)).toBeLessThan(1);
    });
  });
}
