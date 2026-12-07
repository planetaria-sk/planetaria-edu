// SIM-022, the cosmic distance ladder: the page in a browser.
import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, watch, tid, setRange, boxes } from './helpers.js';
import {
  FONTS,
  OBJECTS,
  RUNGS,
  choose,
  openSim,
  settle,
  state,
  useFont,
} from './sim022-helpers.js';

const WIDTHS = VIEWPORTS.filter((vp) => [1440, 1024, 390].includes(vp.width));

/** The boxes of the labels of the picture, as the learner sees them. */
const labelBoxes = (page) =>
  page.evaluate(() => {
    const stage = document.querySelector('[data-region="stage"]').getBoundingClientRect();
    return [...document.querySelectorAll('[data-region="stage"] .body-label')].map((e) => {
      const r = e.getBoundingClientRect();
      return {
        id: e.dataset.testid,
        x: r.left - stage.left,
        y: r.top - stage.top,
        width: r.width,
        height: r.height,
        stage: { width: stage.width, height: stage.height },
      };
    });
  });
const overlaps = (a, b) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const vp of WIDTHS) {
  test.describe(`SIM-022 at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const family of FONTS) {
      test(`no two labels lie on each other for any object, ${family ? 'wide font' : 'system font'}`, async ({
        page,
      }) => {
        test.setTimeout(60000);
        const problems = watch(page);
        await openSim(page);
        await useFont(page, family);
        for (const object of OBJECTS) {
          await choose(page, object);
          await settle(page);
          await page.evaluate(
            () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
          );
          const boxesNow = await labelBoxes(page);
          expect(boxesNow.length).toBeGreaterThan(20);
          for (const [i, a] of boxesNow.entries()) {
            expect(a.x, `${object}: ${a.id} inside, left`).toBeGreaterThanOrEqual(-0.5);
            expect(a.x + a.width, `${object}: ${a.id} inside, right`).toBeLessThanOrEqual(
              a.stage.width + 0.5,
            );
            expect(a.y, `${object}: ${a.id} inside, top`).toBeGreaterThanOrEqual(-0.5);
            expect(a.y + a.height, `${object}: ${a.id} inside, bottom`).toBeLessThanOrEqual(
              a.stage.height + 0.5,
            );
            for (const b of boxesNow.slice(i + 1)) {
              expect(overlaps(a, b), `${object}: ${a.id} on ${b.id}`).toBe(false);
            }
          }
        }
        expect(problems).toEqual([]);
      });
    }

    test('the objects, the rungs and the sliders work, and the page writes no text on a canvas', async ({
      page,
    }) => {
      const problems = watch(page);
      await openSim(page);
      expect((await state(page)).objectId).toBe('andromeda');
      for (const object of OBJECTS) {
        await choose(page, object);
        await settle(page);
        expect((await state(page)).objectId).toBe(object);
        await expect(tid(page, `object-${object}`)).toHaveAttribute('aria-pressed', 'true');
      }
      for (const rung of RUNGS) {
        await tid(page, `rung-${rung}`).click();
        expect((await state(page)).rung).toBe(rung);
      }
      await setRange(tid(page, 'slider-redshift'), Math.log10(10));
      const moved = await state(page);
      expect(moved.sigmas[4]).toBeCloseTo(10, 6);
      expect(moved.rate.high).toBeGreaterThan(moved.rate.low);
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
      expect(problems).toEqual([]);
    });

    test('the marker moves by keys and by the pointer, and snaps to an object', async ({
      page,
    }) => {
      await openSim(page);
      const handle = tid(page, 'marker-handle');
      await handle.focus();
      const before = await state(page);
      await page.keyboard.press('ArrowRight');
      const after = await state(page);
      expect(after.position - before.position).toBeCloseTo(0.1, 6);
      expect(after.objectId).toBeNull();
      await page.keyboard.press('Home');
      expect((await state(page)).position).toBeCloseTo(8.4, 6);
      await page.keyboard.press('PageUp');
      expect((await state(page)).position).toBeCloseTo(9.4, 6);
      await page.keyboard.press('End');
      expect((await state(page)).position).toBeCloseTo(26.7, 6);
      const box = await tid(page, 'stage').boundingBox();
      const x = await page.evaluate(() => window.sim022.layout().xOf(Math.log10(0.3844e9)));
      await page.mouse.click(box.x + x, box.y + box.height - 3);
      expect((await state(page)).objectId).toBe('moon');
    });

    test('the numeric panel keeps its place whatever the distance', async ({ page }) => {
      await openSim(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      const before = await boxes(page);
      for (const object of ['moon', 'sun', 'coma', 'distant']) {
        await choose(page, object);
        await settle(page);
        await page.evaluate(() => window.scrollTo(0, 0));
        const now = await boxes(page);
        for (const key of Object.keys(now).filter((k) => /panel|row|value/.test(k))) {
          expect(now[key], `${object}: ${key}`).toEqual(before[key]);
        }
      }
    });
  });
}

test.describe('SIM-022 more', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('with reduced motion the marker is at once where it is sent', async ({ page }) => {
    await openSim(page, { reducedMotion: true });
    await choose(page, 'moon');
    const now = await state(page);
    expect(now.animating).toBe(false);
    expect(now.shown).toBe(now.position);
  });

  test('without it the marker glides and then arrives', async ({ page }) => {
    await openSim(page);
    await choose(page, 'distant');
    await settle(page);
    const now = await state(page);
    expect(now.shown).toBe(now.position);
  });

  test('works from a subpath: every request stays under the prefix', async ({ page }) => {
    const problems = watch(page);
    const urls = [];
    page.on('request', (r) => urls.push(r.url()));
    await openSim(page, { base: SUBPATH_BASE });
    await choose(page, 'virgo');
    expect(urls.filter((u) => !u.startsWith(SUBPATH_BASE) && !u.startsWith('data:'))).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('the rung with a page of its own links to it, by a relative address', async ({ page }) => {
    await openSim(page);
    await tid(page, 'rung-parallax').click();
    await expect(tid(page, 'rung-link')).toHaveAttribute('href', '../stellar-parallax/');
    await tid(page, 'rung-supernovae').click();
    await expect(tid(page, 'rung-link')).toBeHidden();
  });
});
