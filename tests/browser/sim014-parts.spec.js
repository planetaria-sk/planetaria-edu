// SIM-014 parts 2 and 3: the control of three choices, the night view with its regions and the
// eyepiece, and the comparison of sizes.
import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, watch, tid } from './helpers.js';
import { MIN_CONTRAST, contrastOfLabels, openSim, text, value } from './sim014-helpers.js';

const REGIONS = ['bowl', 'mizar', 'pleiades', 'lyrae'];

for (const vp of VIEWPORTS) {
  test.describe(`SIM-014 parts 2 and 3 at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const [name, base] of [
      ['root', '/'],
      ['subpath', SUBPATH_BASE],
    ]) {
      test(`${name}: every part opens without errors and writes no text on a canvas`, async ({
        page,
      }) => {
        const problems = watch(page);
        await openSim(page, { base });
        for (const part of ['night', 'sizes', 'day']) {
          await tid(page, `part-${part}`).click();
          await expect(tid(page, `part-${part}`)).toHaveAttribute('aria-pressed', 'true');
        }
        await tid(page, 'part-night').click();
        for (const id of REGIONS) await tid(page, `region-${id}`).click();
        expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
        expect(problems).toEqual([]);
      });
    }

    test('the night picture has Polaris with its note, both Dippers, the pointer line and the grid on', async ({
      page,
    }) => {
      await openSim(page);
      await tid(page, 'part-night').click();
      await expect(tid(page, 'grid-horizon')).toBeChecked();
      await expect(tid(page, 'label-polaris')).toHaveText(text('night.polaris'));
      await expect(tid(page, 'label-polaris-note')).toContainText('48');
      await expect(tid(page, 'label-big-dipper')).toBeVisible();
      await expect(tid(page, 'label-little-dipper')).toBeVisible();
      await expect(tid(page, 'label-ratio')).toContainText('5');
      await expect(tid(page, 'label-pleiades')).toContainText('3');
      await expect(tid(page, 'label-south')).toHaveCount(1);
      // Facing north: Z on the left, V on the right.
      const where = await page.evaluate(() => {
        const l = window.sim014.layout();
        return {
          west: l.anchors.west.x,
          east: l.anchors.east.x,
          north: l.anchors.north.y,
          south: l.anchors.south.y,
        };
      });
      expect(where.west).toBeLessThan(where.east);
      expect(where.north).toBeLessThan(where.south);
      // The state says the date and the hour, and the lean of the pointer line.
      await expect(page.locator('#under')).toContainText('23. septembra 2026');
      await expect(page.locator('#under')).toContainText('°');
    });

    test('a region opens in the eyepiece from the list, from its box and by the keyboard; the sky does not move', async ({
      page,
    }) => {
      await openSim(page);
      await tid(page, 'part-night').click();
      const before = await page.evaluate(() => {
        const l = window.sim014.layout();
        return JSON.stringify([l.night.dots, l.night.named, l.night.pointer]);
      });
      await tid(page, 'region-mizar').click();
      await expect(tid(page, 'region-mizar')).toHaveAttribute('aria-pressed', 'true');
      await expect(tid(page, 'eye-label-bar')).toBeVisible();
      await tid(page, 'region-box-3').click();
      await expect(tid(page, 'region-pleiades')).toHaveAttribute('aria-pressed', 'true');
      await tid(page, 'region-box-4').focus();
      await page.keyboard.press('Enter');
      await expect(tid(page, 'region-lyrae')).toHaveAttribute('aria-pressed', 'true');
      const after = await page.evaluate(() => {
        const l = window.sim014.layout();
        return JSON.stringify([l.night.dots, l.night.named, l.night.pointer]);
      });
      expect(after).toBe(before);
    });

    test('the regions give their angles in the table, and the finer views are one choice away', async ({
      page,
    }) => {
      await openSim(page);
      await tid(page, 'part-night').click();
      await tid(page, 'region-bowl').click();
      await expect(value(page, 'deg')).toHaveText(/^10[.,]2\d°$/);
      await tid(page, 'angle-1').click();
      await expect(value(page, 'deg')).toHaveText(/^5[.,]3\d°$/);
      await tid(page, 'region-mizar').click();
      await expect(value(page, 'arcmin')).toHaveText(/^11[.,]\d+′$/);
      await tid(page, 'level-1').click();
      await expect(value(page, 'arcsec')).toHaveText(/^14[.,]\d+″$/);
      await tid(page, 'region-lyrae').click();
      await expect(value(page, 'arcsec')).toHaveText(/^20[89]/);
      // One view only: no choice of a finer one.
      await expect(tid(page, 'level-1')).toBeHidden();
      await tid(page, 'region-pleiades').click();
      await expect(tid(page, 'level-1')).toBeHidden();
      await expect(page.locator('#eye-text')).toContainText('Stephen Rahn');
      await expect(tid(page, 'region-planet')).toHaveCount(0);
    });

    test('the Moon of the Pleiades lies wholly inside the eyepiece, clear of the dashed circle and of every star name', async ({
      page,
    }) => {
      await openSim(page);
      await tid(page, 'part-night').click();
      await tid(page, 'region-pleiades').click();
      await expect(page.locator('[data-testid^="eye-label-star-"]').first()).toBeVisible();
      const found = await page.evaluate(() => {
        const l = window.sim014.eyepiece();
        const canvas = document.querySelector('[data-testid="eyepiece"]').getBoundingClientRect();
        const names = [...document.querySelectorAll('[data-testid^="eye-label-"]')]
          .filter((e) => !e.hidden)
          .map((e) => {
            const b = e.getBoundingClientRect();
            return {
              id: e.dataset.testid,
              x: b.left - canvas.left,
              y: b.top - canvas.top,
              width: b.width,
              height: b.height,
            };
          });
        return {
          cx: l.cx,
          cy: l.cy,
          radius: l.radius,
          moon: l.discs.find((d) => d.id === 'moon'),
          ring: l.discs.find((d) => d.id === 'extent'),
          names,
        };
      });
      const { moon, ring } = found;
      expect(Math.hypot(moon.x - found.cx, moon.y - found.cy) + moon.r).toBeLessThan(found.radius);
      expect(Math.hypot(moon.x - ring.x, moon.y - ring.y)).toBeGreaterThan(ring.r + moon.r);
      for (const n of found.names.filter((x) => x.id.startsWith('eye-label-star-'))) {
        const nx = Math.max(n.x, Math.min(moon.x, n.x + n.width));
        const ny = Math.max(n.y, Math.min(moon.y, n.y + n.height));
        expect(Math.hypot(nx - moon.x, ny - moon.y), n.id).toBeGreaterThan(moon.r);
      }
      // Its own label is inside the eyepiece too.
      const own = found.names.find((n) => n.id === 'eye-label-disc-moon');
      expect(own, 'the label of the Moon is shown').toBeTruthy();
      for (const [x, y] of [
        [own.x, own.y],
        [own.x + own.width, own.y],
        [own.x, own.y + own.height],
        [own.x + own.width, own.y + own.height],
      ])
        expect(Math.hypot(x - found.cx, y - found.cy)).toBeLessThan(found.radius + 1);
    });

    test('the photograph of the Pleiades is fetched and the stars of the catalogue lie on it', async ({
      page,
    }) => {
      const requested = [];
      page.on('request', (r) => requested.push(r.url()));
      await openSim(page);
      await tid(page, 'part-night').click();
      await tid(page, 'region-pleiades').click();
      await expect
        .poll(() => requested.some((u) => u.endsWith('rahn-pleiades-m45.jpg')))
        .toBe(true);
      await expect(page.locator('[data-testid^="eye-label-star-"]').first()).toBeVisible();
    });

    test('the letters, the observer and the labels of the night picture keep their contrast', async ({
      page,
    }) => {
      await openSim(page);
      await tid(page, 'part-night').click();
      const ids = [
        'north',
        'east',
        'south',
        'west',
        'observer',
        'polaris',
        'polaris-note',
        'little-dipper',
        'big-dipper',
        'lyra',
        'pleiades',
        'vega',
        'dubhe',
        'merak',
        'mizar-alcor',
        'ratio',
        'measure-megrez-dubhe',
        'measure-dubhe-merak',
        'region-1',
        'region-4',
      ];
      const found = await contrastOfLabels(page, ids);
      expect(found.length).toBeGreaterThanOrEqual(15);
      for (const { id, ratio } of found) expect(ratio, id).toBeGreaterThanOrEqual(MIN_CONTRAST);
    });

    test('the comparison of sizes has its picture, labels, notes and the angle of the parallax in the table', async ({
      page,
    }) => {
      await openSim(page);
      await tid(page, 'part-sizes').click();
      await expect(tid(page, 'chart-composed')).toBeVisible();
      await expect(tid(page, 'stage')).toBeHidden();
      for (const id of [
        'venus-0',
        'venus-4',
        'jupiter-values',
        'saturn-disc',
        'saturn-rings',
        'bar',
        'coin',
        'detail',
        'detail-parallax',
        'detail-neptune',
      ]) {
        await expect(tid(page, `chart-label-${id}`)).toBeVisible();
      }
      await expect(tid(page, 'chart-label-spot')).toHaveCount(0);
      await expect(value(page, 'mas')).toHaveText(/^768/);
      await expect(page.locator('#sizes-text')).toContainText('1 euro');
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
      // Every label of the chart lies inside the picture.
      const outside = await page.evaluate(() => {
        const box = document.querySelector('[data-testid="chart"]').getBoundingClientRect();
        return [...document.querySelectorAll('[data-testid^="chart-label-"]')]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return (
              r.left < box.left - 1 ||
              r.right > box.right + 1 ||
              r.top < box.top - 1 ||
              r.bottom > box.bottom + 1
            );
          })
          .map((e) => e.dataset.testid);
      });
      expect(outside).toEqual([]);
    });

    test('the reset goes back to part 1, and the labels switch hides the names but keeps the figures', async ({
      page,
    }) => {
      await openSim(page);
      await tid(page, 'part-night').click();
      await tid(page, 'region-bowl').click();
      await tid(page, 'labels-switch').uncheck();
      await expect(tid(page, 'label-polaris')).toHaveCSS('visibility', 'hidden');
      await expect(tid(page, 'label-polaris-note')).toHaveCSS('visibility', 'visible');
      await tid(page, 'reset').click();
      await expect(tid(page, 'part-day')).toHaveAttribute('aria-pressed', 'true');
      await expect(tid(page, 'step-circle')).toHaveAttribute('aria-pressed', 'true');
    });
  });
}
