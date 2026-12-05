// The catalogue of SIM-016 as an accordion, in place (A51).
import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import { openSim, holdAt, row, star, state, starsOf } from './sim016-helpers.js';

const s = (key) => SK[`sim016.${key}`] ?? `missing ${key}`;
const panel = (page, n) => tid(page, `panel-${n}`);
const words = (page, n) => panel(page, n).locator('p:visible');
const OWN = ['moon', 'variable', 'rings', 'year'];
const group = (one) => (OWN.includes(one.kind) ? one.kind : 'plain');
const expanded = (page) =>
  page
    .locator('.star-row')
    .evaluateAll((rows) => rows.map((r) => r.getAttribute('aria-expanded') === 'true'));
const only = (n) => Array.from({ length: 7 }, (_, i) => i + 1 === n);
const NONE = only(0);

/** Where things stand on the page, to the tenth of a pixel. */
const boxes = (page, selector) =>
  page.evaluate(
    (all) =>
      [...document.querySelectorAll(all)].map((e) => {
        const r = e.getBoundingClientRect();
        return [r.x, r.y + window.scrollY, r.width, r.height].map((v) => Math.round(v * 10));
      }),
    selector,
  );
const box = (locator) => locator.boundingBox();

for (const vp of VIEWPORTS) {
  const wide = vp.width >= 1024;
  test.describe(`SIM-016 accordion at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('is a button for each row with its expanded state, under a heading', async ({ page }) => {
      await openSim(page);
      await expect(page.locator('.star-rows li > h3 > button.star-row')).toHaveCount(7);
      expect(await expanded(page)).toEqual(NONE);
      for (let n = 1; n <= 7; n++) {
        await expect(row(page, n)).not.toHaveAttribute('aria-pressed', /.*/);
        await expect(row(page, n)).toHaveAttribute('aria-controls', `row-panel-${n}`);
        await expect(panel(page, n)).toHaveAttribute('id', `row-panel-${n}`);
        await expect(panel(page, n)).toBeHidden();
      }
      await holdAt(page, 400);
      await row(page, 2).click();
      await expect(page.getByRole('region', { name: /^Hviezda 2:/ })).toBeVisible();
    });

    test('opens one row where it stands, and closes it again or on reset', async ({ page }) => {
      await openSim(page);
      await holdAt(page, 400);
      const order = () =>
        page.locator('.star-row .row-number').evaluateAll((all) => all.map((e) => e.textContent));
      const numbers = await order();
      await row(page, 5).click();
      expect(await expanded(page)).toEqual(only(5));
      await expect(panel(page, 5)).toBeVisible();
      expect(await order()).toEqual(numbers);
      const tops = (await boxes(page, '.star-rows > li')).map(([, y]) => y);
      expect(tops).toEqual([...tops].sort((a, b) => a - b));
      await row(page, 2).click();
      expect(await expanded(page)).toEqual(only(2));
      await expect(panel(page, 5)).toBeHidden();
      await row(page, 2).click();
      expect(await expanded(page)).toEqual(NONE);
      await row(page, 3).click();
      await tid(page, 'reset').click();
      expect(await expanded(page)).toEqual(NONE);
      await expect(panel(page, 3)).toBeHidden();
    });

    test('opens from the circle on the picture, by pointer and by keyboard', async ({ page }) => {
      await openSim(page);
      await holdAt(page, 400);
      await star(page, 4).click();
      expect(await expanded(page)).toEqual(only(4));
      await star(page, 4).press('Enter');
      expect(await expanded(page)).toEqual(NONE);
      await row(page, 6).press('Space');
      expect(await expanded(page)).toEqual(only(6));
    });

    test('frames the open row around its button, its curve and its words (A56)', async ({
      page,
    }) => {
      await openSim(page);
      await holdAt(page, 400);
      // Whatever in the list draws a line in the colour of the text.
      const frames = () =>
        page.locator('.star-rows').evaluate((list) => {
          const colour = getComputedStyle(list).color;
          return [...list.querySelectorAll('*')]
            .filter((element) => {
              const style = getComputedStyle(element);
              return ['borderTop', 'outline'].some(
                (side) =>
                  style[`${side}Style`] !== 'none' &&
                  parseFloat(style[`${side}Width`]) >= 2 &&
                  style[`${side}Color`] === colour,
              );
            })
            .map((element) => {
              const { x, y, width, height } = element.getBoundingClientRect();
              return { x, y, width, height };
            });
        });
      expect(await frames()).toEqual([]);
      for (const n of [1, 4, 7]) {
        await row(page, n).click();
        await page.mouse.move(0, 0);
        const found = await frames();
        expect(found).toHaveLength(1);
        const [frame] = found;
        for (const part of [row(page, n), row(page, n).locator('.row-curve'), panel(page, n)]) {
          const inner = await box(part);
          expect(inner.x).toBeGreaterThanOrEqual(frame.x - 0.5);
          expect(inner.y).toBeGreaterThanOrEqual(frame.y - 0.5);
          expect(inner.x + inner.width).toBeLessThanOrEqual(frame.x + frame.width + 0.5);
          expect(inner.y + inner.height).toBeLessThanOrEqual(frame.y + frame.height + 0.5);
        }
        // The words keep clear of the line.
        const text = await box(words(page, n).last());
        expect(text.x - frame.x).toBeGreaterThanOrEqual(4);
        expect(frame.y + frame.height - text.y - text.height).toBeGreaterThanOrEqual(2);
        await row(page, n).click();
        await page.mouse.move(0, 0);
        expect(await frames()).toEqual([]);
      }
    });

    test('says what the case of each star is, following its state', async ({ page }) => {
      await openSim(page);
      await holdAt(page, 400);
      const stars = await starsOf(page);
      for (const kind of ['moon', 'variable', 'rings', 'short', 'year', 'twice']) {
        const found = stars.find((one) => one.kind === kind);
        await holdAt(page, 400);
        await row(page, found.number).click();
        const { status } = (await state(page)).stars[found.number - 1];
        const eruption = found.kind === 'year' ? [s('case.year.eruption')] : [];
        await expect(words(page, found.number)).toHaveText([
          s(`case.${group(found)}.${status}`),
          ...eruption,
        ]);
        await row(page, found.number).click();
      }
      // The words follow the state while the row stays open.
      const found = stars.find((one) => one.kind === 'moon');
      await holdAt(page, found.first + 1);
      await row(page, found.number).click();
      for (const [dip, status] of ['one', 'candidate', 'repeated'].entries()) {
        await holdAt(page, found.first + dip * found.period + 1);
        await expect(words(page, found.number)).toHaveText(s(`case.moon.${status}`));
      }
      await expect(page.locator('.row-note')).toHaveCount(0);
    });

    test('explains the eruption in the row of star 4 from the moment it begins (A61, A64)', async ({
      page,
    }) => {
      await openSim(page);
      const found = (await starsOf(page))[3];
      expect(found.kind).toBe('year');
      const { at } = found.eruption;
      await holdAt(page, at - 1);
      await row(page, 4).click();
      await expect(words(page, 4)).toHaveText([s('case.year.one')]);
      const all = '[data-region], .star-row, .row-curve, .row-panel';
      const before = await boxes(page, all);
      await holdAt(page, at + 1);
      await expect(words(page, 4)).toHaveText([s('case.year.one'), s('case.year.eruption')]);
      expect(await boxes(page, all)).toEqual(before);
    });

    test('draws the open curve taller on the same time axis, still recorded live', async ({
      page,
    }) => {
      await openSim(page);
      const found = (await starsOf(page))[0];
      await holdAt(page, 100);
      const curve = (n) => row(page, n).locator('.row-curve');
      const closed = await box(curve(1));
      await row(page, 1).click();
      const open = await box(curve(1));
      expect(open.height).toBeGreaterThanOrEqual(Math.max(56, 1.5 * closed.height));
      for (const other of [open, await box(curve(2))]) {
        expect(Math.abs(other.x - closed.x)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(other.width - closed.width)).toBeLessThanOrEqual(0.5);
      }
      const reach = () =>
        curve(found.number).evaluate((canvas) => {
          const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
          for (let x = canvas.width - 1; x >= 0; x--) {
            for (let y = 0; y < canvas.height; y++) {
              if (data[4 * (y * canvas.width + x) + 3] > 60) return x / canvas.width;
            }
          }
          return 0;
        });
      for (const time of [100, 300]) {
        await holdAt(page, time);
        expect(Math.abs((await reach()) - time / 400), String(time)).toBeLessThan(0.02);
      }
    });

    test('shifts nothing during a run while a row is open', async ({ page }) => {
      await openSim(page);
      const stars = await starsOf(page);
      const all = '[data-region], .star-row, .row-curve, .row-badge, .playback button';
      for (const kind of ['moon', 'variable', 'rings', 'short', 'year']) {
        const found = stars.find((one) => one.kind === kind);
        await holdAt(page, found.first + 0.5);
        await row(page, found.number).click();
        const start = await boxes(page, all);
        for (const time of [found.first + found.period + 1, 300, 400]) {
          await holdAt(page, time);
          expect(await boxes(page, all), `${kind} ${time}`).toEqual(start);
        }
        await row(page, found.number).click();
      }
    });

    if (wide) {
      test('keeps the height of the catalogue, the other rows slimmer, all in view', async ({
        page,
      }) => {
        await openSim(page);
        await holdAt(page, 400);
        const fixed = '[data-region="library"], [data-region="controls"], .axis-ticks';
        const before = await boxes(page, fixed);
        const closed = (await box(row(page, 1))).height;
        for (let n = 1; n <= 7; n++) {
          await row(page, n).click();
          expect(await boxes(page, fixed), `row ${n}`).toEqual(before);
          const controls = await box(page.locator('[data-region="controls"]'));
          expect(controls.y + controls.height).toBeLessThanOrEqual(vp.height);
          // Nothing of the open row is cut off, and the list holds all of it.
          const text = await panel(page, n).evaluate((e) => [e.scrollHeight, e.clientHeight]);
          expect(text[0]).toBeLessThanOrEqual(text[1] + 1);
          const list = await box(page.locator('.star-rows'));
          const last = await box(page.locator('.star-rows > li').last());
          expect(last.y + last.height).toBeLessThanOrEqual(list.y + list.height + 1);
          const other = (n % 7) + 1;
          const slim = await box(row(page, other));
          expect(slim.height).toBeLessThan(closed);
          expect(slim.height).toBeGreaterThanOrEqual(24);
          for (const part of ['.row-number', '.row-cutout', '.row-curve', '.row-badge']) {
            const inner = await box(row(page, other).locator(part));
            expect(inner.height, part).toBeGreaterThanOrEqual(12);
            expect(inner.y, part).toBeGreaterThanOrEqual(slim.y - 0.5);
            expect(inner.y + inner.height, part).toBeLessThanOrEqual(slim.y + slim.height + 0.5);
          }
          const cut = await box(row(page, other).locator('.row-cutout'));
          expect(Math.abs(cut.width - cut.height)).toBeLessThanOrEqual(0.5);
          await row(page, n).click();
          expect((await box(row(page, 1))).height).toBe(closed);
        }
      });

      test('keeps the other rows 24 pixels high beside an open row of six lines', async ({
        page,
      }) => {
        // A wider font of another system wraps the longest words of an open row onto six lines.
        // The lines are forced here, so that the test asks the same of every system.
        await openSim(page);
        await holdAt(page, 400);
        for (let n = 1; n <= 7; n++) {
          await row(page, n).click();
          await panel(page, n).evaluate((element) => {
            const eruption = element.querySelector('.row-eruption:not([hidden])');
            for (const p of element.querySelectorAll('p')) {
              const lines = p === eruption ? 2 : eruption ? 4 : 6;
              p.style.whiteSpace = 'pre';
              p.textContent = Array(lines).fill('riadok').join('\n');
            }
          });
          const slim = await box(row(page, (n % 7) + 1));
          expect(slim.height, `row ${n}`).toBeGreaterThanOrEqual(24);
          const text = await panel(page, n).evaluate((e) => [e.scrollHeight, e.clientHeight]);
          expect(text[0]).toBeLessThanOrEqual(text[1] + 1);
          await row(page, n).click();
        }
      });
    } else {
      test('makes the page longer by the open row, nothing above it moving', async ({ page }) => {
        await openSim(page);
        await holdAt(page, 400);
        const height = () => page.evaluate(() => document.documentElement.scrollHeight);
        const before = await height();
        const above = await boxes(
          page,
          '[data-region="stage"], [data-region="controls"], .star-rows > li:nth-child(-n+3)',
        );
        await row(page, 4).click();
        expect(await height()).toBeGreaterThan(before);
        expect(
          await boxes(
            page,
            '[data-region="stage"], [data-region="controls"], .star-rows > li:nth-child(-n+3)',
          ),
        ).toEqual(above);
      });
    }
  });
}
