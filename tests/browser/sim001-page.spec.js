import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, watch, tid } from './helpers.js';
import {
  CLEAR,
  openSim,
  state,
  clock,
  value,
  scrubTo,
  waitForPhase,
  holdSignalAt,
  at,
} from './sim001-helpers.js';

const REGIONS = [
  'title',
  'kind',
  'scale',
  'stage',
  'timescales',
  'playback',
  'speed',
  'send',
  'sun',
  'presets',
  'panel',
];
const NBSP = '\u00a0';

for (const vp of VIEWPORTS) {
  test.describe(`SIM-001 page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('loads, plays and sends with no console errors, warnings or failed requests', async ({
      page,
    }) => {
      const problems = watch(page);
      await openSim(page);
      await tid(page, 'play-toggle').click();
      await page.waitForTimeout(200);
      await tid(page, 'send').click();
      await waitForPhase(page, 'received');
      expect(problems).toEqual([]);
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
    });

    test('initial state: stopped on 1 January 2027, and nothing moves by itself', async ({
      page,
    }) => {
      await openSim(page);
      expect(await clock(page)).toMatchObject({ time: CLEAR, state: 'stopped' });
      await expect(value(page, 'date')).toHaveText(`1.${NBSP}${SK['date.month.1']}${NBSP}2027`);
      await expect(value(page, 'distance')).toHaveText('136.7');
      await expect(value(page, 'oneWay')).toHaveText('7.6');
      await expect(value(page, 'roundTrip')).toHaveText('15.2');
      for (const [row, unit] of [
        ['distance', 'units.millionKm'],
        ['oneWay', 'units.minute'],
        ['roundTrip', 'units.minute'],
      ]) {
        await expect(page.locator(`[data-row="${row}"] .unit`)).toHaveText(SK[unit]);
      }
      await expect(value(page, 'status')).toHaveText(SK['sim001.status.ready']);
      await expect(tid(page, 'sun-switch')).toBeChecked();
      await expect(tid(page, 'step')).toBeHidden();
      await expect(page.locator('label[for="scrub"]')).toHaveText(SK['sim001.scrub']);
      await page.waitForTimeout(300);
      expect((await clock(page)).time).toBe(CLEAR);
    });

    test('has every part of the blueprint, in order, and says what is not to scale', async ({
      page,
    }) => {
      await openSim(page);
      const order = await page
        .locator('[data-region]')
        .evaluateAll((els) => els.map((e) => e.dataset.region));
      expect(order).toEqual(REGIONS);
      await expect(page.locator('h1')).toHaveText(SK['sim001.title']);
      await expect(page.locator('[data-region="kind"]')).toHaveText(SK['sim001.kind']);
      await expect(page.locator('[data-region="scale"]')).toHaveText(SK['sim001.scale']);
      await expect(page.locator('[data-region="timescales"]')).toContainText(
        SK['sim001.note.planetsMove'],
      );
      await expect(tid(page, 'scale-orbital')).toContainText('10');
      await expect(tid(page, 'scale-signal')).toContainText('11');
    });

    test('lays out per the blueprint: square stage, two columns only when wide', async ({
      page,
    }) => {
      await openSim(page);
      const r = await page.evaluate(() =>
        Object.fromEntries(
          [...document.querySelectorAll('[data-region]')].map((e) => [
            e.dataset.region,
            e.getBoundingClientRect().toJSON(),
          ]),
        ),
      );
      expect(Math.abs(r.stage.width - r.stage.height)).toBeLessThan(1);
      // The time-scale statement sits directly under the stage at every width (A15).
      expect(r.timescales.top - r.stage.bottom).toBeGreaterThanOrEqual(0);
      expect(r.timescales.top - r.stage.bottom).toBeLessThanOrEqual(24);
      expect(Math.abs(r.timescales.left - r.stage.left)).toBeLessThan(1);
      if (vp.width >= 1024) {
        expect(r.playback.left).toBeGreaterThanOrEqual(r.stage.right - 0.5);
        expect(r.stage.bottom).toBeLessThanOrEqual(vp.height);
      } else {
        expect(r.playback.top).toBeGreaterThanOrEqual(r.timescales.bottom - 0.5);
        expect(r.panel.top).toBeGreaterThanOrEqual(r.presets.bottom - 0.5);
      }
      if (vp.width >= 1024) {
        for (const name of REGIONS) expect(r[name].bottom, name).toBeLessThanOrEqual(vp.height);
        const height = await page.evaluate(() => document.documentElement.scrollHeight);
        expect(height).toBeLessThanOrEqual(vp.height);
      }
      const { sw, cw } = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
      }));
      expect(sw).toBeLessThanOrEqual(cw);
    });

    test('keeps orbits, planets, labels and the signal inside the stage', async ({ page }) => {
      await openSim(page);
      for (const time of [
        CLEAR,
        at(2000, 1, 1),
        at(2003, 8, 27),
        at(2019, 9, 2),
        at(2049, 12, 31),
      ]) {
        await scrubTo(page, time);
        const outside = await page.evaluate(() => {
          const stage = document.querySelector('[data-testid="stage"]').getBoundingClientRect();
          const layout = window.sim001.layout();
          const points = [...layout.orbits.earth, ...layout.orbits.mars, layout.earth, layout.mars];
          const bad = points.filter(
            (p) => p.x < 0 || p.y < 0 || p.x > stage.width || p.y > stage.height,
          ).length;
          const labels = ['sun', 'earth', 'mars'].filter((n) => {
            const r = document.querySelector(`[data-testid="label-${n}"]`).getBoundingClientRect();
            return (
              r.width === 0 ||
              r.left < stage.left - 0.5 ||
              r.right > stage.right + 0.5 ||
              r.top < stage.top - 0.5 ||
              r.bottom > stage.bottom + 0.5
            );
          });
          return { points: points.length, bad, labels };
        });
        expect(outside.points).toBeGreaterThan(300);
        expect(outside).toMatchObject({ bad: 0, labels: [] });
      }
      await scrubTo(page, CLEAR);
      await holdSignalAt(page, 0.5);
      expect((await state(page)).signal.progress).toBeCloseTo(0.5, 6);
      const inside = await page.evaluate(() => {
        const s = window.sim001.layout().signal;
        const stage = document.querySelector('[data-testid="stage"]').getBoundingClientRect();
        return s.x >= 0 && s.y >= 0 && s.x <= stage.width && s.y <= stage.height;
      });
      expect(inside).toBe(true);
    });
  });
}

test('SIM-001: no user-facing literal outside the locale files', async ({ page }) => {
  await page.route('**/locales/**/*.json', async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    const marked = Object.fromEntries(Object.keys(data).map((k) => [k, `§${k}§`]));
    await route.fulfill({ response, json: marked });
  });
  await openSim(page);
  const collect = () =>
    page.evaluate(() => {
      const texts = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (['SCRIPT', 'STYLE'].includes(node.parentElement.tagName)) continue;
        const text = node.textContent.trim();
        if (text) texts.push(text);
      }
      const attributes = [];
      for (const el of document.querySelectorAll('[aria-label],[title],[alt],[aria-valuetext]')) {
        for (const name of ['aria-label', 'title', 'alt', 'aria-valuetext']) {
          if (el.hasAttribute(name)) attributes.push(el.getAttribute(name));
        }
      }
      return { texts, attributes, title: document.title };
    });
  const marker = /^(§[^§]+§)+$/;
  // A spoken slider value may be a formatted number followed by a unit from the locale file.
  const spoken = /^([\u2212\d\u202f.]+ )?(§[^§]+§)+$/;
  const number = /^[−\d\u202f.]+$/;
  for (const time of [CLEAR, at(2019, 9, 2), at(2023, 11, 18)]) {
    await scrubTo(page, time);
    const found = await collect();
    expect(found.texts.filter((t) => !marker.test(t) && !number.test(t))).toEqual([]);
    expect(found.attributes.filter((a) => !spoken.test(a))).toEqual([]);
    expect(found.title).toMatch(marker);
    expect(found.texts.length).toBeGreaterThanOrEqual(15);
  }
});
