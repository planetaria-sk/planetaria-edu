// Owner review 2026-12-05 (chore c10): the time axis of the curve fits the chosen transit, a switch
// restores the common axis of the group, and the contacts with the star's edge are marked and
// named in a legend.
import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import { openSim, scrubTo, select } from './sim005-helpers.js';

const ticksOf = (page) => page.locator('.tick-hour').allInnerTexts();
/** The numbers as the page writes them: the minus sign and the digits of the default format. */
const written = (values, digits) =>
  values.map((v) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(digits));
const axisOf = (page) => page.evaluate(() => window.sim005.session.getState().axis);
const legendOf = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="legend"] li')].map((li) => ({
      kind: li.dataset.kind,
      shown: li.checkVisibility({ visibilityProperty: true }),
      text: li.textContent.trim(),
    })),
  );

for (const vp of VIEWPORTS) {
  test.describe(`SIM-005 time axis and contacts at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('opens on the axis that fits the transit, with its statement', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'axis-switch')).not.toBeChecked();
      const axis = await axisOf(page);
      expect(axis.mode).toBe('fitted');
      expect(await ticksOf(page)).toEqual(written(axis.ticks, axis.digits));
      await expect(page.locator('[data-testid="time-note"]')).toHaveText(SK['sim005.time.fitted']);
      await expect(page.locator('[data-testid="time-note"]')).toContainText('1.5');
      await expect(page.locator('label.switch', { has: tid(page, 'axis-switch') })).toHaveText(
        SK['sim005.axisCommon'],
      );
    });

    test('the switch restores the common axis of the group, and back', async ({ page }) => {
      await openSim(page);
      await tid(page, 'axis-switch').check();
      expect((await axisOf(page)).mode).toBe('common');
      expect(await ticksOf(page)).toEqual(
        ['-48', '-36', '-24', '-12', '0', '12', '24', '36', '48'].map((t) => t.replace('-', '−')),
      );
      await expect(page.locator('[data-testid="time-note"]')).toHaveText(SK['sim005.time.common']);
      // The switch stays while another transit of the group is chosen: durations are compared.
      await select(page, 'mars');
      await expect(tid(page, 'axis-switch')).toBeChecked();
      expect(await ticksOf(page)).toHaveLength(9);
      await tid(page, 'axis-switch').uncheck();
      expect((await axisOf(page)).mode).toBe('fitted');
    });

    test('never rescales during playback, nor when the rings are taken off', async ({ page }) => {
      await openSim(page);
      await select(page, 'saturn');
      const first = await ticksOf(page);
      const axis = await axisOf(page);
      for (const progress of [0.2, 0.5, 0.9, 1]) {
        await scrubTo(page, progress);
        expect(await ticksOf(page)).toEqual(first);
        expect(await axisOf(page)).toEqual(axis);
      }
      await tid(page, 'rings-switch').uncheck();
      expect(await ticksOf(page)).toEqual(first);
      expect(await axisOf(page)).toEqual(axis);
    });

    test('names the contacts in a legend, only of what crosses the star', async ({ page }) => {
      await openSim(page);
      const kinds = async () => (await legendOf(page)).filter((e) => e.shown).map((e) => e.kind);
      expect(await kinds()).toEqual(['planet']);
      await select(page, 'saturn');
      expect(await kinds()).toEqual(['planet', 'ring']);
      await tid(page, 'rings-switch').uncheck();
      expect(await kinds()).toEqual(['planet']);
      await select(page, 'earth-moon');
      expect(await kinds()).toEqual(['planet', 'moon']);
      const all = await legendOf(page);
      expect(all.map((e) => e.kind)).toEqual(['planet', 'ring', 'moon']);
      expect(all.map((e) => e.text)).toEqual([
        SK['sim005.legend.planet'],
        SK['sim005.legend.ring'],
        SK['sim005.legend.moon'],
      ]);
      await expect(tid(page, 'legend')).toContainText(SK['sim005.legend.heading']);
      expect(SK['sim005.legend.heading']).toMatch(/[Pp]rv\p{L}+ a posledn\p{L}+ dotyk/u);
    });

    test('moves nothing when another transit or the switch is chosen', async ({ page }) => {
      await openSim(page);
      const boxes = () =>
        page.evaluate(() => {
          window.scrollTo(0, 0);
          return ['stage', 'curve', 'side', 'panel', 'explanation', 'playback', 'controls'].map(
            (name) => {
              const r = document.querySelector(`[data-region="${name}"]`).getBoundingClientRect();
              return [
                name,
                Math.round(r.x),
                Math.round(r.y),
                Math.round(r.width),
                Math.round(r.height),
              ];
            },
          );
        });
      const first = await boxes();
      for (const id of [
        'saturn',
        'earth-moon',
        'model-ring',
        'hd-209458-b',
        'toi-1075-b',
        'jupiter',
      ]) {
        await select(page, id);
        expect(await boxes(), id).toEqual(first);
      }
      await tid(page, 'axis-switch').check();
      expect(await boxes(), 'common axis').toEqual(first);
    });

    test('draws the marks of the contacts where the curve passes through them', async ({
      page,
    }) => {
      await openSim(page);
      await select(page, 'saturn');
      await scrubTo(page, 0.9);
      const found = await page.evaluate(async () => {
        const { curveLayout, COLOURS } = await import('../../lib/render/transit-scene.js');
        const canvas = document.querySelector('[data-testid="curve"]');
        const box = canvas.getBoundingClientRect();
        const layout = curveLayout(window.sim005.session.getState(), {
          width: box.width,
          height: box.height,
        });
        const k = canvas.width / box.width;
        const ctx = canvas.getContext('2d');
        const colour = (x, y) =>
          [...ctx.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data].slice(0, 3);
        const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
        return layout.marks.map((m) => ({
          kind: m.kind,
          edge: m.edge,
          got: colour(m.x, m.y),
          want: hex(COLOURS.marks[m.kind]),
        }));
      });
      expect(found.map((f) => `${f.kind} ${f.edge}`).sort()).toEqual([
        'planet first',
        'planet last',
        'ring first',
        'ring last',
      ]);
      for (const f of found) {
        f.got.forEach((c, i) =>
          expect(Math.abs(c - f.want[i]), `${f.kind} ${f.edge}`).toBeLessThan(4),
        );
      }
    });

    // Owner, 2026-12-06: the depth axis is the square root of the depth. What the page draws, in px.
    test('draws the dips of Mars and of the Earth, and no vertical jump at the ingress', async ({
      page,
    }) => {
      await openSim(page);
      const m = await page.evaluate(async () => {
        const { curveLayout } = await import('../../lib/render/transit-scene.js');
        const { computeState } = await import('../../lib/core/transit-state.js');
        const canvas = document.querySelector('[data-testid="curve"]');
        const box = canvas.getBoundingClientRect();
        const size = { width: box.width, height: box.height };
        const measure = (system) => {
          const l = curveLayout(computeState({ system, progress: 0.5 }), size);
          const flat = l.ticks.y[0].y;
          const drawn = Math.max(...l.points.map((p) => p.y)) - flat;
          const first = l.points.findIndex((p) => p.y > flat + 1e-9);
          let largest = 0;
          for (let i = 1; i < l.points.length; i++) {
            largest = Math.max(largest, Math.abs(l.points[i].y - l.points[i - 1].y));
          }
          return { drawn, firstStep: l.points[first].y - flat, largest };
        };
        return {
          size,
          mars: measure('mars'),
          earth: measure('earth'),
          jupiter: measure('jupiter'),
        };
      });
      test.info().annotations.push({
        type: 'dips',
        description: `${vp.name}: canvas ${m.size.width.toFixed(0)} x ${m.size.height.toFixed(0)}, Mars ${m.mars.drawn.toFixed(1)} px, Earth ${m.earth.drawn.toFixed(1)} px, Jupiter ${m.jupiter.drawn.toFixed(1)} px, first step ${m.jupiter.firstStep.toFixed(2)} px, largest step ${m.jupiter.largest.toFixed(1)} px`,
      });
      // The stated numbers are for the two widths of the owner's review, 1440 and 390 px; the
      // curve of the 1024 x 768 window is lower and draws the same dips smaller.
      const stated = vp.width === 1440 || vp.width === 390;
      expect(m.mars.drawn).toBeGreaterThanOrEqual(stated ? 6 : 4);
      expect(m.earth.drawn).toBeGreaterThanOrEqual(stated ? 11 : 8);
      expect(m.jupiter.firstStep).toBeLessThan(1);
      expect(m.jupiter.largest / m.jupiter.drawn).toBeLessThan(0.04);
    });

    // The widths are stated, not only bounded: they go into the report with the captures.
    test('shows Saturn with rings plainly different from Saturn without, on the opening axis', async ({
      page,
    }) => {
      await openSim(page);
      await select(page, 'saturn');
      const widths = await page.evaluate(async () => {
        const { curveLayout } = await import('../../lib/render/transit-scene.js');
        const { computeState } = await import('../../lib/core/transit-state.js');
        const { systemById } = await import('../../lib/physics/transit-systems.js');
        const canvas = document.querySelector('[data-testid="curve"]');
        const box = canvas.getBoundingClientRect();
        const size = { width: box.width, height: box.height };
        const system = systemById('saturn');
        const outer = Math.max(...system.ring.bands.map((b) => b.outer));
        const measure = (rings) => {
          const state = computeState({ system: 'saturn', progress: 0.5, rings });
          const l = curveLayout(state, size);
          const radius = rings ? outer : system.planet.radius;
          const first = l.marks.find(
            (m) => m.kind === (rings ? 'ring' : 'planet') && m.edge === 'first',
          );
          const inside = l.x(-(system.star.radius - radius) / state.speed / 3600);
          const flat = l.ticks.y[0].y;
          const planet = l.marks.find((m) => m.kind === 'planet' && m.edge === 'first');
          return {
            plot: l.plot.right - l.plot.left,
            ingress: inside - first.x,
            shoulder: planet.y - flat,
            deepest: Math.max(...l.points.map((p) => p.y)) - flat,
          };
        };
        return { rings: measure(true), bare: measure(false) };
      });
      const { rings, bare } = widths;
      test.info().annotations.push({
        type: 'widths',
        description: `${vp.name}: plot ${rings.plot.toFixed(0)} px, ingress with rings ${rings.ingress.toFixed(1)} px, without ${bare.ingress.toFixed(1)} px, shoulder ${rings.shoulder.toFixed(1)} px`,
      });
      // From the radii: the ingress is 10.9 % of the plot with rings and 4.7 % without.
      expect(rings.ingress / rings.plot).toBeGreaterThan(0.1);
      expect(bare.ingress / bare.plot).toBeLessThan(0.055);
      expect(rings.ingress / bare.ingress).toBeGreaterThan(2.3);
      expect(rings.ingress).toBeGreaterThanOrEqual(vp.width >= 1024 ? 50 : 22);
      expect(rings.ingress - bare.ingress).toBeGreaterThanOrEqual(vp.width >= 1024 ? 28 : 12);
      // The shoulders and the deeper maximum are part of what the eye sees.
      expect(rings.shoulder).toBeGreaterThan(30);
      expect(rings.deepest).toBeGreaterThan(bare.deepest);
    });
  });
}
