import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, boxes, tid } from './helpers.js';
import {
  DAY,
  PERIOD,
  A_END,
  B_END,
  compare,
  openSim,
  scrubTo,
  setEccentricity,
  setInterval,
  setSpeed,
  waitForTime,
  value,
} from './sim003-helpers.js';

const ROWS = ['time', 'distance', 'speed', 'areaA', 'areaB', 'ratio'];

/** Boxes of the regions, rows, sliders, comparison and time-scale line. */
async function measure(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const extra = await page.evaluate(
    (ids) =>
      ids
        .map((id) => document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect())
        .map((r) => [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 100) / 100)),
    [
      'stage',
      'scrub-readout',
      'speed-readout',
      'eccentricity-readout',
      'interval-readout',
      'comparison-canvas',
      'compare',
      'cmp-area-a',
      'cmp-area-b',
      'labels-switch',
      'scale-time',
    ],
  );
  return { ...(await boxes(page)), extra };
}

for (const vp of VIEWPORTS) {
  test.describe(`SIM-003 numeric panel at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('has the approved rows with units and precision (SIM-003.8)', async ({ page }) => {
      await openSim(page);
      await expect(page.locator('[data-row]')).toHaveCount(ROWS.length);
      await expect(page.locator('[data-row] .label')).toHaveText(
        ROWS.map((row) => SK[`sim003.panel.${row}`]),
      );
      await expect(value(page, 'areaA')).toHaveText('0.000');
      await expect(value(page, 'ratio')).toHaveText(SK['panel.noValue']);
      await scrubTo(page, PERIOD / 4);
      const au = SK['sim003.unit.au'];
      for (const [row, shown, unit] of [
        ['time', '91', SK['units.day']],
        ['distance', '0.500', au],
        ['speed', '51.6', SK['sim003.unit.kmPerSecond']],
        ['areaA', '0.223', `${au}²`],
        ['areaB', '0.000', `${au}²`],
      ]) {
        await expect(value(page, row)).toHaveText(shown);
        await expect(page.locator(`[data-row="${row}"] .unit`)).toHaveText(unit);
      }
      await scrubTo(page, (3 * PERIOD) / 4);
      await expect(value(page, 'distance')).toHaveText('1.500');
      await expect(value(page, 'speed')).toHaveText('17.2');
      await expect(value(page, 'areaA')).toHaveText('0.447');
      await expect(value(page, 'ratio')).toHaveText(SK['panel.noValue']);
      await scrubTo(page, B_END() + DAY);
      await expect(value(page, 'areaB')).toHaveText('0.447');
      await expect(value(page, 'ratio')).toHaveText('1.000');
      await scrubTo(page, PERIOD);
      await expect(value(page, 'time')).toHaveText('365');
    });

    // Amendment A25.
    test('at e = 0 the area rows name no apsis, and nothing moves', async ({ page }) => {
      await openSim(page);
      const label = (row) => page.locator(`[data-row="${row}"] .label`);
      // Also where the longer words need a second line.
      for (const spacing of ['normal', '0.5em']) {
        await page.addStyleTag({
          content: `[data-row^='area'] .label { letter-spacing: ${spacing}; }`,
        });
        await setEccentricity(page, 0.5);
        const base = await measure(page);
        await setEccentricity(page, 0);
        for (const name of ['A', 'B']) {
          await expect(label(`area${name}`)).toHaveText(SK[`sim003.panel.area${name}.circle`]);
        }
        expect(await measure(page), spacing).toEqual(base);
        await setEccentricity(page, 0.01);
        for (const name of ['A', 'B']) {
          await expect(label(`area${name}`)).toHaveText(SK[`sim003.panel.area${name}`]);
        }
      }
    });

    test('nothing moves or resizes in any state', async ({ page }) => {
      await openSim(page);
      const base = await measure(page);
      expect(Object.keys(base).length).toBeGreaterThan(20);
      const same = async (what) => expect(await measure(page), what).toEqual(base);
      for (const time of [DAY, PERIOD / 4, A_END() + DAY, (3 * PERIOD) / 4, B_END(), PERIOD, 0]) {
        await scrubTo(page, time);
        await same(`day ${time / DAY}`);
      }
      await tid(page, 'play-toggle').click();
      await waitForTime(page, 5 * DAY);
      await same('running');
      await tid(page, 'play-toggle').click();
      await same('paused');
      for (const e of [0, 0.8]) {
        await setEccentricity(page, e);
        await same(`e = ${e}`);
        await scrubTo(page, PERIOD);
        await same(`e = ${e}, finished`);
      }
      for (const days of [15, 90]) {
        await setInterval(page, days);
        await scrubTo(page, PERIOD);
        await same(`${days} d`);
      }
      await scrubTo(page, PERIOD);
      await compare(page);
      await same('compared');
      await setSpeed(page, 80);
      await same('80 d/s');
      await tid(page, 'labels-switch').click();
      await same('labels off');
    });

    test('reduced motion: stepping moves and resizes nothing', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      const base = await measure(page);
      for (let i = 0; i < 7; i++) {
        await tid(page, 'step').click();
        expect(await measure(page), `step ${i + 1}`).toEqual(base);
      }
    });
  });
}
