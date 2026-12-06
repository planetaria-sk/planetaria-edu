import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import { bottomOfModule, openSim, scrubTo, select, snapshot, state } from './sim005-helpers.js';

// Owner, 2026-12-06 (chore c10): the simulated measurements, an optional layer on the curve.
const dots = (page) => page.evaluate(() => window.sim005.session.getState().dots.length);
const pictures = (page) =>
  page.evaluate(() => [...document.querySelectorAll('canvas')].map((c) => c.toDataURL()));

for (const vp of VIEWPORTS) {
  test.describe(`SIM-005 simulated measurements at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('are off at first; with the switch off the page is what it was', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'measure-switch')).not.toBeChecked();
      await expect(tid(page, 'precision')).toBeDisabled();
      await expect(tid(page, 'legend-dots')).toBeHidden();
      await expect(tid(page, 'measure-note')).toBeHidden();
      await expect(tid(page, 'measure-source')).toBeHidden();
      // The sentence of the purpose is always there; the dots are not.
      await expect(page.locator('#measure-purpose')).toHaveText(
        SK['sim005.measure.purpose'].replace('{ppm}', '84'),
      );
      await scrubTo(page, 1);
      expect(await dots(page)).toBe(0);
      // On and off again, the pictures are those of the beginning.
      const first = await snapshot(page);
      await tid(page, 'measure-switch').check();
      expect((await snapshot(page)).pictures).not.toEqual(first.pictures);
      await tid(page, 'measure-switch').uncheck();
      expect(await snapshot(page)).toEqual(first);
    });

    test('come as the playback reaches them, and the same every time', async ({ page }) => {
      await openSim(page);
      await tid(page, 'measure-switch').check();
      await expect(tid(page, 'precision')).toBeEnabled();
      expect(await dots(page)).toBe(0);
      await scrubTo(page, 0.4);
      const early = await dots(page);
      const earlyPictures = await pictures(page);
      await scrubTo(page, 1);
      const late = await dots(page);
      expect(early).toBeGreaterThan(50);
      expect(late).toBeGreaterThan(early + 50);
      // Back to the same moment: the same picture, dot for dot.
      await scrubTo(page, 0.4);
      expect(await pictures(page)).toEqual(earlyPictures);
      // And in a new run of the page.
      const again = await page.context().newPage();
      await openSim(again);
      await tid(again, 'measure-switch').check();
      await scrubTo(again, 0.4);
      expect(await pictures(again)).toEqual(earlyPictures);
    });

    test('name the dots simulated in the legend, the notes and the statement of content', async ({
      page,
    }) => {
      await openSim(page);
      await tid(page, 'measure-switch').check();
      await expect(tid(page, 'legend-dots')).toBeVisible();
      await expect(tid(page, 'legend-dots')).toHaveText(SK['sim005.legend.dots']);
      await expect(tid(page, 'measure-note')).toContainText('nie pozorovania ani údaje');
      await expect(tid(page, 'measure-source')).toContainText('WASP');
      await tid(page, 'precision').selectOption('space');
      await expect(tid(page, 'measure-source')).toContainText('Kepler');
      await expect(page.locator('#explain-measured')).toContainText('nie sú pozorovania ani údaje');
      const everything = await page.evaluate(() => document.body.innerText);
      expect(everything).not.toMatch(/pozorované (dáta|merania)|namerané dáta/i);
    });

    // The layout of the curve as the page draws it now.
    const layoutOf = (page) =>
      page.evaluate(async () => {
        const { curveLayout } = await import('../../lib/render/transit-scene.js');
        const box = document.querySelector('[data-testid="curve"]').getBoundingClientRect();
        const state = window.sim005.session.getState();
        const l = curveLayout(state, { width: box.width, height: box.height });
        const zero = l.ticks.y.find((t) => t.value === 0).y;
        return {
          zero,
          ticks: l.ticks.y,
          dip: Math.max(...l.points.map((p) => p.y)) - zero,
          dots: l.dots.length,
          means: l.means,
          half: state.fitted.half,
        };
      });

    test('fit the axis to the option and the telescope, and the caption and the ticks say so', async ({
      page,
    }) => {
      await openSim(page);
      await select(page, 'earth');
      await tid(page, 'measure-switch').check();
      await scrubTo(page, 1);
      const ticks = () => page.locator('.tick-depth').allTextContents();
      // From the ground the Earth's axis is the scatter: 1 %, in percent.
      expect((await layoutOf(page)).half).toBe(0.01);
      expect((await ticks()).map((t) => t.replace(/\s/g, ''))).toEqual([
        '\u22121.0%',
        '\u22120.5%',
        '0',
        '0.5%',
        '1.0%',
      ]);
      await expect(page.locator('[data-testid="axis-note"]')).toContainText(
        'lineárna a prispôsobená',
      );
      await expect(page.locator('[data-testid="axis-note"]')).toContainText('nedajú porovnávať');
      // From space it is 400 ppm, written in ppm.
      await tid(page, 'precision').selectOption('space');
      expect((await layoutOf(page)).half).toBe(400e-6);
      expect((await ticks())[0].replace(/\s/g, '')).toBe('\u2212400ppm');
      await expect(page.locator('[data-testid="axis-note"]')).toContainText('400');
      // Jupiter from space: percent again.
      await select(page, 'jupiter');
      expect((await layoutOf(page)).half).toBe(0.015);
    });

    test('draw the 84 ppm of the Earth 10 px deep from space and under 2 px from the ground', async ({
      page,
    }) => {
      await openSim(page);
      await select(page, 'earth');
      await tid(page, 'measure-switch').check();
      await scrubTo(page, 1);
      await tid(page, 'precision').selectOption('space');
      expect((await layoutOf(page)).dip).toBeGreaterThanOrEqual(10);
      await tid(page, 'precision').selectOption('ground');
      expect((await layoutOf(page)).dip).toBeLessThan(2);
    });

    test('draw the mean of each hour as a bar, named in the legend, from six measurements', async ({
      page,
    }) => {
      await openSim(page);
      await expect(tid(page, 'legend-means')).toBeHidden();
      await select(page, 'jupiter');
      await tid(page, 'measure-switch').check();
      await expect(tid(page, 'legend-means')).toBeVisible();
      await expect(tid(page, 'legend-means')).toHaveText('priemer za hodinu');
      await scrubTo(page, 0.3);
      const early = (await layoutOf(page)).means.length;
      await scrubTo(page, 1);
      const late = await layoutOf(page);
      expect(late.means.length).toBeGreaterThan(early);
      expect(late.means.length).toBeGreaterThan(30);
      // A bar is an hour wide: the hours of the axis are (to - from) wide over the plot.
      const widths = late.means.map((m) => m.x1 - m.x0);
      for (const w of widths) expect(w).toBeCloseTo(widths[0], 6);
      await expect(page.locator('[data-testid="measure-note"]')).toContainText('nezávisl');
    });

    test('show the dip of the Earth in the hourly means from space and not from the ground', async ({
      page,
    }) => {
      await openSim(page);
      await select(page, 'earth');
      await tid(page, 'measure-switch').check();
      await scrubTo(page, 1);
      const ratio = () =>
        page.evaluate(() => {
          const s = window.sim005.session.getState();
          const inside = s.means.filter((m) => m.inside);
          const outside = s.means.filter((m) => m.outside);
          const avg = (l) => l.reduce((a, m) => a + m.value, 0) / l.length;
          const error = s.measurement.hourSigma * Math.sqrt(1 / inside.length + 1 / outside.length);
          return {
            difference: avg(inside) - avg(outside),
            ratio: (avg(inside) - avg(outside)) / error,
          };
        });
      await tid(page, 'precision').selectOption('space');
      const space = await ratio();
      expect(space.difference).toBeGreaterThanOrEqual(50e-6);
      expect(space.ratio).toBeGreaterThan(1.5);
      await tid(page, 'precision').selectOption('ground');
      expect(Math.abs((await ratio()).ratio)).toBeLessThan(1);
      // Jupiter shows from both.
      await select(page, 'jupiter');
      await scrubTo(page, 1);
      expect((await ratio()).ratio).toBeGreaterThan(10);
      await tid(page, 'precision').selectOption('space');
      expect((await ratio()).ratio).toBeGreaterThan(10);
    });

    test('are drawn in the enlarged view too, on the fitted axis; the Moon stays below the noise', async ({
      page,
    }) => {
      await openSim(page);
      await select(page, 'earth-moon');
      await tid(page, 'zoom-switch').check();
      await tid(page, 'measure-switch').check();
      await scrubTo(page, 1);
      expect(await dots(page)).toBeGreaterThan(0);
      // The enlarged switch stays as it was, and is not used while the measurements are on.
      await expect(tid(page, 'zoom-switch')).toBeDisabled();
      await expect(tid(page, 'zoom-switch')).toBeChecked();
      const note = page.locator('[data-testid="measure-note"]');
      await expect(note).toContainText('Zväčšený pohľad sa s meraniami nepoužije');
      await expect(note).toContainText('Krok Mesiaca (');
      await expect(note).toContainText('v šume ho nevidno');
      await tid(page, 'precision').selectOption('space');
      await expect(note).toContainText('Krok Mesiaca (');
      await tid(page, 'measure-switch').uncheck();
      await expect(tid(page, 'zoom-switch')).toBeEnabled();
      await expect(tid(page, 'zoom-switch')).toBeChecked();
    });

    test('keep their place while another option is chosen, and a reset turns them off', async ({
      page,
    }) => {
      await openSim(page);
      await tid(page, 'measure-switch').check();
      await tid(page, 'precision').selectOption('space');
      await select(page, 'saturn');
      await expect(tid(page, 'measure-switch')).toBeChecked();
      await expect(tid(page, 'precision')).toHaveValue('space');
      await tid(page, 'reset').click();
      await expect(tid(page, 'measure-switch')).not.toBeChecked();
      await expect(tid(page, 'precision')).toHaveValue('ground');
    });

    test('can be reached and used by keyboard', async ({ page }) => {
      await openSim(page);
      await tid(page, 'measure-switch').focus();
      await page.keyboard.press('Space');
      await expect(tid(page, 'measure-switch')).toBeChecked();
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => document.activeElement.dataset.testid)).toBe('precision');
      await page.keyboard.press('Shift+Tab');
      expect(await page.evaluate(() => document.activeElement.dataset.testid)).toBe(
        'measure-switch',
      );
    });

    test('keep the module in the window with the switch on, in a wide font', async ({ page }) => {
      await openSim(page);
      await tid(page, 'measure-switch').check();
      for (const id of ['jupiter', 'earth', 'saturn']) {
        await select(page, id);
        await scrubTo(page, 1);
        const wide = await state(page);
        expect(wide.measuring).toBe(true);
        if (vp.width >= 1024) {
          expect(await bottomOfModule(page), id).toBeLessThanOrEqual(vp.height);
        }
      }
    });
  });
}
