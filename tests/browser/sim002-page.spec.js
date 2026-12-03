import { test, expect } from '@playwright/test';
import { LAUNCH_WINDOWS } from '../../site/lib/physics/launch-window-table.js';
import { WINDOW_LIMIT } from '../../site/lib/physics/launch-windows.js';
import { VIEWPORTS, SK, watch, tid } from './helpers.js';
import {
  DEFAULT,
  INSIDE,
  NONE,
  NBSP,
  openSim,
  clock,
  value,
  scrubTo,
  waitForPhase,
  holdFlightAt,
  windowText,
  phaseText,
  setSpeed,
  at,
} from './sim002-helpers.js';

const REGIONS = [
  'title',
  'kind',
  'scale',
  'stage',
  'playback',
  'speed',
  'launch',
  'panel',
  'comparison',
  'timescales',
  'explanation',
];
/** What must be visible without scrolling on the wide windows (A16). */
const MODULE = REGIONS.filter((name) => name !== 'explanation');
const BODIES = ['sun', 'earth', 'mars', 'ship'];

for (const vp of VIEWPORTS) {
  test.describe(`SIM-002 page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('loads, waits, flies and arrives with no console errors or failed requests', async ({
      page,
    }) => {
      const problems = watch(page);
      await openSim(page);
      await setSpeed(page, 100);
      await tid(page, 'launch').click();
      await waitForPhase(page, 'arrived');
      expect(problems).toEqual([]);
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
    });

    test('initial state: stopped on 1 June 2026, no ship, nothing moves by itself', async ({
      page,
    }) => {
      await openSim(page);
      expect(await clock(page)).toMatchObject({ time: DEFAULT, state: 'stopped' });
      await expect(value(page, 'date')).toHaveText(`1.${NBSP}${SK['date.month.6']}${NBSP}2026`);
      await expect(value(page, 'window')).toHaveText(windowText('opensIn', 106));
      await expect(value(page, 'phase')).toHaveText(phaseText('ahead', 128));
      await expect(page.locator('[data-row="phase"] .label')).toHaveText(SK['sim002.panel.phase']);
      for (const row of ['elapsed', 'total', 'distance', 'oneWay', 'roundTrip']) {
        await expect(value(page, row)).toHaveText(SK['panel.noValue']);
      }
      // A row without a value shows no unit (the shared panel); the units are checked in flight.
      await expect(value(page, 'status')).toHaveText(SK['sim002.status.ready']);
      await expect(tid(page, 'launch')).toHaveText(SK['sim002.launch']);
      await expect(tid(page, 'launch')).toBeEnabled();
      await expect(tid(page, 'step')).toBeHidden();
      await expect(tid(page, 'label-ship')).toBeHidden();
      await page.waitForTimeout(300);
      expect((await clock(page)).time).toBe(DEFAULT);
    });

    test('says whether Mars is ahead or behind, with a positive angle (A20)', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, at(2027, 9, 7));
      await expect(value(page, 'phase')).toHaveText(phaseText('behind', 101));
      await scrubTo(page, INSIDE);
      await expect(value(page, 'phase')).toHaveText(phaseText('ahead', 63));
    });

    test('has every part of the blueprint, in order, with its statements', async ({ page }) => {
      await openSim(page);
      const order = await page
        .locator('[data-region]')
        .evaluateAll((els) => els.map((e) => e.dataset.region));
      expect(order).toEqual(REGIONS);
      await expect(page.locator('h1')).toHaveText(SK['sim002.title']);
      await expect(page.locator('[data-region="kind"]')).toHaveText(SK['sim002.kind']);
      await expect(page.locator('[data-region="scale"]')).toHaveText(SK['sim002.scale']);
      for (const key of ['sim002.window.what', 'sim002.idealised', 'sim002.window.wider']) {
        await expect(page.locator('[data-region="explanation"]')).toContainText(SK[key]);
      }
      await expect(tid(page, 'scale-orbital')).toContainText(`1${NBSP}s = 10${NBSP}d`);
      await expect(tid(page, 'scale-waiting')).toContainText(`1${NBSP}s = 100${NBSP}d`);
      await expect(tid(page, 'cmp-time-ideal')).toHaveText(`259${NBSP}${SK['units.day']}`);
      await expect(tid(page, 'cmp-phase-ideal')).toHaveText(`44${SK['units.degree']}`);
      await expect(tid(page, 'cmp-repeat-ideal')).toHaveText(`780${NBSP}${SK['units.day']}`);
    });

    test('lays out per the blueprint', async ({ page }) => {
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
      if (vp.width >= 1024) {
        // Left column: stage, then the time scales. Right column: the controls and values.
        expect(r.playback.left).toBeGreaterThanOrEqual(r.stage.right - 0.5);
        expect(r.comparison.left).toBeGreaterThanOrEqual(r.stage.right - 0.5);
        expect(r.timescales.top - r.stage.bottom).toBeGreaterThanOrEqual(0);
        expect(r.timescales.top - r.stage.bottom).toBeLessThanOrEqual(24);
        expect(Math.abs(r.timescales.left - r.stage.left)).toBeLessThan(1);
        for (const name of MODULE) expect(r[name].bottom, name).toBeLessThanOrEqual(vp.height);
      } else {
        const column = ['stage', 'playback', 'launch', 'panel', 'comparison', 'timescales'];
        column.slice(1).forEach((name, i) => {
          expect(r[name].top, name).toBeGreaterThanOrEqual(r[column[i]].bottom - 0.5);
        });
      }
      // The explanation is a block of its own under the whole module, as wide as the module.
      for (const name of MODULE.filter((n) => n !== 'speed')) {
        expect(r.explanation.top, name).toBeGreaterThanOrEqual(r[name].bottom - 0.5);
      }
      expect(Math.abs(r.explanation.left - r.stage.left)).toBeLessThan(1);
      expect(Math.abs(r.explanation.right - r.panel.right)).toBeLessThan(1);
      const { sw, cw } = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
      }));
      expect(sw).toBeLessThanOrEqual(cw);
    });

    test('shows the whole module without scrolling on the wide windows, also in a wide font', async ({
      page,
    }) => {
      test.skip(vp.width < 1024, 'narrow windows scroll by design');
      await openSim(page);
      await page.addStyleTag({
        content: ":root { --font-body: Verdana, 'DejaVu Sans', sans-serif; }",
      });
      const bottoms = await page.evaluate(
        (names) =>
          names.map(
            (n) => document.querySelector(`[data-region="${n}"]`).getBoundingClientRect().bottom,
          ),
        MODULE,
      );
      expect(Math.max(...bottoms)).toBeLessThanOrEqual(vp.height);
    });

    // A16: nothing folds away; the whole explanation is open at every width.
    // SIM-002.12: the page says in plain words what the limit of a window is.
    test('states how low-energy is measured and the limit the model uses', async ({ page }) => {
      await openSim(page);
      const limit = (WINDOW_LIMIT / 1000).toFixed(1);
      const stated = SK['sim002.window.limit']?.replace('{limit}', limit) ?? 'no statement';
      await expect(page.locator('[data-region="explanation"]')).toContainText(stated);
      expect(limit).toBe('7.7');
    });

    test('shows the whole explanation, with nothing to open', async ({ page }) => {
      await openSim(page);
      for (const key of ['sim002.window.what', 'sim002.idealised', 'sim002.window.wider']) {
        await expect(page.getByText(SK[key])).toBeVisible();
      }
      await expect(page.locator('[data-region="explanation"] h2')).toHaveText(
        SK['sim002.explain.heading'],
      );
      await expect(page.locator('details, summary')).toHaveCount(0);
    });

    // A19: the label of the ship keeps clear of every other label, in every flight.
    test('the label of the ship never touches another label, and never leaves the stage', async ({
      page,
    }) => {
      await openSim(page);
      const found = await page.evaluate((windows) => {
        const { clock: c, session } = window.sim002;
        const rect = (id) =>
          document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect();
        const touching = [];
        let moments = 0;
        let preferred = 0;
        for (const { opens, closes } of windows) {
          for (const departure of [opens, (opens + closes) / 2, closes]) {
            session.reset();
            session.scrub(departure);
            session.launch();
            c.pause();
            const start = window.sim002.session.getState().time;
            const days = window.sim002.session.getState().total / 86400;
            for (let day = 0; day <= days; day += 5) {
              session.scrub(start + day * 86400);
              const stage = rect('stage');
              const ship = rect('label-ship');
              moments++;
              const at = window.sim002.layout().ship;
              if (ship.right <= stage.left + at.x && ship.top >= stage.top + at.y) preferred++;
              const out =
                ship.left < stage.left - 0.5 ||
                ship.right > stage.right + 0.5 ||
                ship.top < stage.top - 0.5 ||
                ship.bottom > stage.bottom + 0.5;
              const near = ['label-sun', 'label-earth', 'label-mars'].filter((id) => {
                const o = rect(id);
                const gap = Math.max(
                  o.left - ship.right,
                  ship.left - o.right,
                  o.top - ship.bottom,
                  ship.top - o.bottom,
                );
                return gap < 1.5;
              });
              if (out || near.length) touching.push(`${departure} day ${day}: ${near} ${out}`);
            }
          }
        }
        return { moments, preferred, count: touching.length, first: touching.slice(0, 5) };
      }, LAUNCH_WINDOWS);
      expect(found.moments).toBeGreaterThan(2000);
      expect(found).toMatchObject({ count: 0, first: [] });
      // It stays below left of the ship unless something is in the way.
      expect(found.preferred / found.moments).toBeGreaterThan(0.6);
    });

    test('keeps orbits, transfer ellipse, ship and labels inside the stage', async ({ page }) => {
      await openSim(page);
      const check = () =>
        page.evaluate(() => {
          const stage = document.querySelector('[data-testid="stage"]').getBoundingClientRect();
          const layout = window.sim002.layout();
          const points = [
            ...layout.orbits.earth,
            ...layout.orbits.mars,
            ...(layout.transfer?.ellipse ?? []),
            layout.earth,
            layout.mars,
            ...(layout.ship ? [layout.ship] : []),
          ];
          const bad = points.filter(
            (p) => p.x < 0 || p.y < 0 || p.x > stage.width || p.y > stage.height,
          ).length;
          const labels = [...document.querySelectorAll('.body-label')]
            .filter((e) => !e.hidden)
            .filter((e) => {
              const r = e.getBoundingClientRect();
              return (
                r.width === 0 ||
                r.left < stage.left - 0.5 ||
                r.right > stage.right + 0.5 ||
                r.top < stage.top - 0.5 ||
                r.bottom > stage.bottom + 0.5
              );
            }).length;
          return { points: points.length, bad, labels, ship: layout.ship !== null };
        });
      for (const time of [DEFAULT, at(2000, 1, 1), at(2049, 12, 31)]) {
        await scrubTo(page, time);
        const found = await check();
        expect(found.points).toBeGreaterThan(300);
        expect(found).toMatchObject({ bad: 0, labels: 0, ship: false });
      }
      // The longest and the farthest-reaching flights: 2022 and 2037.
      for (const departure of [INSIDE, at(2022, 9, 2), at(2037, 8, 20)]) {
        for (const days of [0, 90, 180, 300]) {
          await holdFlightAt(page, days, departure);
          const found = await check();
          expect(found.points).toBeGreaterThan(600);
          expect(found).toMatchObject({ bad: 0, labels: 0, ship: true });
        }
      }
      for (const name of BODIES) await expect(tid(page, `label-${name}`)).toBeVisible();
    });
  });
}

test('SIM-002: no user-facing literal outside the locale files', async ({ page }) => {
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
  const allowed = /^([−\d\u202f.]+\s?)?(§[^§]+§)+$|^[−\d\u202f.]+$/;
  const check = async () => {
    const found = await collect();
    expect(found.texts.filter((t) => !allowed.test(t))).toEqual([]);
    expect(found.attributes.filter((a) => !allowed.test(a))).toEqual([]);
    expect(found.title).toMatch(/^§[^§]+§$/);
    expect(found.texts.length).toBeGreaterThanOrEqual(30);
  };
  await check();
  await tid(page, 'launch').click();
  await check();
  await holdFlightAt(page, 100);
  await check();
  await scrubTo(page, NONE);
  await check();
});
