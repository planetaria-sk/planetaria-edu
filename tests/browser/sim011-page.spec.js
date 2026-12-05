import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, watch, tid } from './helpers.js';
import {
  DAY,
  MOONS,
  REGIONS,
  MODULE,
  openSim,
  clock,
  scrubTo,
  setSpeed,
  chooseDate,
  words,
  rowDates,
} from './sim011-helpers.js';

for (const vp of VIEWPORTS) {
  test.describe(`SIM-011 page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('loads, plays to the end with no console errors or failed requests', async ({ page }) => {
      const problems = watch(page);
      await openSim(page);
      await setSpeed(page, 24);
      await scrubTo(page, 7 * DAY);
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.sim011.clock.finished, null, { timeout: 10000 });
      await chooseDate(page, 20, 6, 2030);
      await tid(page, 'next-night').click();
      expect(problems).toEqual([]);
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
    });

    test('initial state: stopped on the first night of Galileo', async ({ page }) => {
      await openSim(page);
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped', end: 8 * DAY });
      await expect(tid(page, 'part-galileo')).toHaveAttribute('aria-pressed', 'true');
      await expect(tid(page, 'part-modern')).toHaveAttribute('aria-pressed', 'false');
      expect(await rowDates(page)).toEqual([words(7, 1, 1610), ...Array(8).fill('')]);
      await expect(tid(page, 'names-switch')).not.toBeChecked();
      await expect(tid(page, 'previous-night')).toBeDisabled();
      await page.waitForTimeout(200);
      expect((await clock(page)).time).toBe(0);
    });

    test('has every part of the blueprint, in order, with its statements', async ({ page }) => {
      await openSim(page);
      const order = await page
        .locator('[data-region]')
        .evaluateAll((els) => els.map((e) => e.dataset.region));
      expect(order).toEqual(REGIONS);
      await expect(page.locator('h1')).toHaveText(SK['sim011.title']);
      await expect(page).toHaveTitle(SK['sim011.title']);
      await expect(page.locator('[data-region="kind"]')).toHaveText(SK['sim011.kind']);
      await expect(page.locator('[data-region="scale"]')).toContainText(SK['sim011.scale']);
      await expect(page.locator('[data-region="scale"]')).toContainText(SK['sim011.assumptions']);
      await expect(page.locator('[data-region="view-telescope"]')).toContainText(
        SK['sim011.telescope.note'],
      );
      await expect(page.locator('[data-region="view-above"]')).toContainText(
        SK['sim011.above.note'],
      );
      await expect(page.locator('[data-region="notebook"] h2')).toHaveText(
        SK['sim011.view.notebook'],
      );
      await expect(page.locator('[data-region="view-telescope"]')).toContainText(SK['sim011.east']);
      await expect(page.locator('[data-region="view-telescope"]')).toContainText(SK['sim011.west']);
      const explanation = page.locator('[data-region="explanation"]');
      for (const key of [
        'explain.what',
        'explain.galileo',
        'explain.differences',
        'explain.time',
        'explain.accuracy',
      ]) {
        await expect(explanation).toContainText(SK[`sim011.${key}`]);
      }
      await expect(tid(page, 'link-drawings')).toHaveAttribute(
        'href',
        'https://library.si.edu/digital-library/book/sidereusnuncius00gali',
      );
      await expect(tid(page, 'link-mars')).toHaveAttribute('href', '../mars-retrograde-motion/');
      await expect(explanation.locator('a[href^="https://"]')).toHaveCount(8);
      await expect(page.locator('img')).toHaveCount(0);
    });

    test("sets Galileo's record beside the computed row (SIM-011.9)", async ({ page }) => {
      await openSim(page);
      const record = page.locator('[data-region="record"]');
      await expect(record).toContainText(SK['sim011.record.galileo.7']);
      await expect(record).toContainText(SK['sim011.record.compare.7']);
      await scrubTo(page, 6 * DAY);
      await expect(record).toContainText(SK['sim011.record.galileo.13']);
      expect(await record.innerText()).not.toContain(SK['sim011.record.galileo.7']);
      await tid(page, 'part-modern').click();
      await expect(record).toContainText(SK['sim011.record.modern']);
      expect(await record.innerText()).not.toContain(SK['sim011.record.galileo.13']);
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
      expect(r['view-above'].top).toBeGreaterThanOrEqual(r['view-telescope'].bottom - 0.5);
      expect(r.notebook.top).toBeGreaterThanOrEqual(r['view-above'].bottom - 0.5);
      if (vp.width >= 1024) {
        expect(r.dates.left).toBeGreaterThanOrEqual(r.stage.right - 0.5);
        expect(Math.abs(r.dates.top - r.stage.top)).toBeLessThan(24);
        expect(r.panel.top).toBeGreaterThanOrEqual(r.controls.bottom - 0.5);
        expect(r['view-telescope'].width).toBeGreaterThanOrEqual(560);
        for (const name of MODULE) expect(r[name].bottom, name).toBeLessThanOrEqual(vp.height);
      } else {
        expect(r.dates.top).toBeGreaterThanOrEqual(r.stage.bottom - 0.5);
        expect(r.playback.top).toBeGreaterThanOrEqual(r.dates.bottom - 0.5);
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

    test('still fits with reduced motion and in a wide font', async ({ page }) => {
      test.skip(vp.width < 1024, 'narrow windows scroll by design');
      for (const reducedMotion of [false, true]) {
        await openSim(page, { reducedMotion });
        for (const family of [null, "Verdana, 'DejaVu Sans', sans-serif"]) {
          if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
          for (const prepare of [
            () => scrubTo(page, 4 * DAY),
            () => chooseDate(page, 30, 9, 2030),
          ]) {
            await prepare();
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

    test('keeps every moon, orbit and row in frame', async ({ page }) => {
      await openSim(page);
      const strays = await page.evaluate((day) => {
        const out = [];
        const box = (id) => document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect();
        for (const date of [null, { year: 2031, month: 7, day: 4 }]) {
          for (let d = 0; d <= 8; d += 0.25) {
            window.sim011.renderFrame(
              date ? { part: 'modern', date, offset: d * day } : { offset: d * day },
              0,
              60,
            );
            for (const [id, layout] of [
              ['stage', window.sim011.telescopeLayout()],
              ['above', window.sim011.topLayout()],
            ]) {
              const c = box(id);
              for (const m of layout.moons) {
                if (m.x < 3 || m.y < 3 || m.x > c.width - 3 || m.y > c.height - 3) {
                  out.push(`${id} ${m.name} ${d}`);
                }
              }
              if (id === 'above') {
                if (Math.max(...layout.orbits) > Math.min(c.width, c.height) / 2) out.push('orbit');
              }
            }
          }
        }
        return out;
      }, DAY);
      expect(strays).toEqual([]);
    });

    // PL-4.7: one offset from the thing named, whatever the time; a label may slide along an
    // edge of its view only where the offset would leave it.
    test('holds every label at one offset from what it names, over a run', async ({ page }) => {
      await openSim(page);
      const complaints = await page.evaluate(
        ({ day, moons }) => {
          const CORNER = {
            above: (a, w, h) => [a.x - w / 2, a.y - a.radius - 2 - h],
            left: (a, w, h) => [a.x - a.radius - 2 - w, a.y - h / 2],
            below: (a, w) => [a.x - w / 2, a.y + a.radius + 2],
            right: (a, w, h) => [a.x + a.radius + 2, a.y - h / 2],
            upperRight: (a, w, h) => [a.x + a.radius + 2, a.y - a.radius - h + 3],
            lowerRight: (a) => [a.x + a.radius + 2, a.y + a.radius],
          };
          const telescope = { io: 'above', europa: 'below', ganymede: 'above', callisto: 'below' };
          const out = [];
          const seen = new Set();
          for (let d = 0; d <= 8; d += 0.11) {
            window.sim011.renderFrame({ offset: d * day, names: true }, 0, 60);
            for (const [view, canvas, layout] of [
              ['tel', 'stage', window.sim011.telescopeLayout()],
              ['top', 'above', window.sim011.topLayout()],
            ]) {
              const c = document.querySelector(`[data-testid="${canvas}"]`).getBoundingClientRect();
              for (const name of ['jupiter', 'earth', ...moons]) {
                if (view === 'tel' && name === 'earth') continue;
                const label = document.querySelector(`[data-testid="label-${view}-${name}"]`);
                const anchor = layout.labels.find((a) => a.name === name);
                if (label.hidden !== !anchor) out.push(`${view} ${name} shown wrongly ${d}`);
                if (!anchor) continue;
                const side =
                  name === 'jupiter'
                    ? view === 'tel'
                      ? 'below'
                      : 'left'
                    : name === 'earth'
                      ? 'right'
                      : view === 'tel'
                        ? telescope[name]
                        : 'upperRight';
                const [w, h] = [label.offsetWidth, label.offsetHeight];
                let [x, y] = CORNER[side](anchor, w, h);
                x = Math.min(Math.max(x, 2), c.width - w - 2);
                y = Math.min(Math.max(y, 2), c.height - h - 2);
                const r = label.getBoundingClientRect();
                if (Math.abs(r.left - c.left - x) > 0.75 || Math.abs(r.top - c.top - y) > 0.75) {
                  out.push(`${view} ${name} off its place ${d}`);
                }
                seen.add(`${view} ${name}`);
              }
            }
          }
          return { out, seen: seen.size };
        },
        { day: DAY, moons: MOONS },
      );
      expect(complaints).toEqual({ out: [], seen: 11 });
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
  });
}
