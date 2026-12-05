import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, boxes, tid } from './helpers.js';
import {
  FONTS,
  ROWS,
  SYSTEMS,
  openSim,
  scrubTo,
  select,
  useFont,
  value,
} from './sim005-helpers.js';

/** Boxes of the regions, rows, views and controls. */
async function measure(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const extra = await page.evaluate(
    (ids) =>
      ids
        .map((id) => document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect())
        .map((r) => [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 100) / 100)),
    [
      'stage',
      'curve',
      'system',
      'note',
      'axis-note',
      'reset',
      'play-toggle',
      'scrub',
      'scrub-readout',
      'rings-switch',
      'zoom-switch',
      'labels-switch',
    ],
  );
  return { ...(await boxes(page)), extra };
}

const shown = async (page, rows) => {
  for (const [row, text] of rows) await expect(value(page, row), row).toHaveText(text);
};

for (const vp of VIEWPORTS) {
  test.describe(`SIM-005 numeric panel at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    // SIM-005.3, .5, .8 and .12
    test('shows radii, ratio, depths, brightness and duration with units', async ({ page }) => {
      await openSim(page);
      await expect(page.locator('[data-row]')).toHaveCount(ROWS.length);
      await expect(page.locator('[data-row] .label')).toHaveText(
        ROWS.map((row) => SK[`sim005.panel.${row}`]),
      );
      const n = ' ';
      const u = ' ';
      await shown(page, [
        ['starRadius', `695${n}700${u}km`],
        ['planetRadius', `69${n}911${u}km`],
        ['ratio', '0.1005'],
        ['maxDepth', `1.0098${u}%`],
        ['maxPpm', `10${n}098${u}ppm`],
        ['depth', `0.0000${u}%`],
        ['ppm', `0${u}ppm`],
        ['brightness', `100.0000${u}%`],
        ['duration', `29.6${u}h`],
      ]);
      await scrubTo(page, 0.5);
      await shown(page, [
        ['depth', `1.0098${u}%`],
        ['brightness', `98.9902${u}%`],
      ]);
      await select(page, 'mars');
      await shown(page, [
        ['maxDepth', `0.0024${u}%`],
        ['maxPpm', `24${u}ppm`],
      ]);
      await select(page, 'earth');
      await shown(page, [
        ['maxDepth', `0.0084${u}%`],
        ['maxPpm', `84${u}ppm`],
        ['duration', `13.0${u}h`],
      ]);
      await select(page, 'hd-209458-b');
      await shown(page, [
        ['starRadius', `803${n}500${u}km`],
        ['planetRadius', `97${n}200${u}km`],
        ['maxDepth', `1.46${u}%`],
        ['maxPpm', `14${n}600${u}ppm`],
        ['duration', `3.07${u}h`],
      ]);
      await select(page, 'toi-1075-b');
      await shown(page, [
        ['maxDepth', `0.080${u}%`],
        ['maxPpm', `799${u}ppm`],
      ]);
    });

    test('nothing moves or resizes in any system or state, also in a wide font', async ({
      page,
    }) => {
      await openSim(page);
      for (const family of FONTS) {
        await useFont(page, family);
        await select(page, 'jupiter');
        const base = await measure(page);
        expect(Object.keys(base).length).toBeGreaterThan(20);
        for (const id of SYSTEMS) {
          await select(page, id);
          for (const progress of [0, 0.5, 1]) {
            await scrubTo(page, progress);
            expect(await measure(page), `${id} ${progress} ${family}`).toEqual(base);
          }
        }
        await select(page, 'earth-moon');
        await tid(page, 'zoom-switch').check();
        expect(await measure(page), 'enlarged').toEqual(base);
        await tid(page, 'labels-switch').click();
        expect(await measure(page), 'labels off').toEqual(base);
        await tid(page, 'reset').click();
        await tid(page, 'play-toggle').click();
        await page.waitForTimeout(150);
        expect(await measure(page), 'running').toEqual(base);
        await tid(page, 'reset').click();
      }
    });

    test('reduced motion: stepping moves and resizes nothing', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      const base = await measure(page);
      for (let i = 0; i < 6; i++) {
        await tid(page, 'step').click();
        expect(await measure(page), `step ${i + 1}`).toEqual(base);
      }
    });
  });
}
