// SIM-022, the cosmic distance ladder: the page in a browser, step by step.
import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, watch, tid, setRange, boxes } from './helpers.js';
import {
  FONTS,
  MODULES,
  OBJECTS,
  RUNGS,
  STEPS,
  choose,
  chooseBySelect,
  goStep,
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
    return [...document.querySelectorAll('[data-region="stage"] .body-label')]
      .filter((e) => e.checkVisibility({ visibilityProperty: true }))
      .map((e) => {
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
const twoFrames = (page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

for (const vp of WIDTHS) {
  test.describe(`SIM-022 at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const step of STEPS) {
      for (const family of FONTS) {
        const font = family ? 'wide font' : 'system font';

        test(`step ${step}, ${font}: no two labels lie on each other for any object`, async ({
          page,
        }) => {
          test.setTimeout(60000);
          const problems = watch(page);
          await openSim(page);
          await useFont(page, family);
          await goStep(page, step);
          for (const object of OBJECTS) {
            await choose(page, object);
            await settle(page);
            await twoFrames(page);
            const now = await labelBoxes(page);
            expect(now.length).toBeGreaterThan(18);
            for (const [i, a] of now.entries()) {
              expect(a.x, `${object}: ${a.id} inside, left`).toBeGreaterThanOrEqual(-0.5);
              expect(a.x + a.width, `${object}: ${a.id} inside, right`).toBeLessThanOrEqual(
                a.stage.width + 0.5,
              );
              expect(a.y, `${object}: ${a.id} inside, top`).toBeGreaterThanOrEqual(-0.5);
              expect(a.y + a.height, `${object}: ${a.id} inside, bottom`).toBeLessThanOrEqual(
                a.stage.height + 0.5,
              );
              for (const b of now.slice(i + 1)) {
                expect(overlaps(a, b), `${object}: ${a.id} on ${b.id}`).toBe(false);
              }
            }
            const ids = now.map((l) => l.id);
            expect(ids.some((id) => id.startsWith('label-unc-'))).toBe(step === 'errors');
            expect(ids.includes('label-marker')).toBe(step !== 'rungs');
          }
          expect(problems).toEqual([]);
        });

        test(`step ${step}, ${font}: the module fits the window without scrolling`, async ({
          page,
        }) => {
          test.skip(vp.width < 1024, 'narrow windows scroll by design');
          await openSim(page);
          await useFont(page, family);
          await goStep(page, step);
          if (step === 'rungs') await tid(page, 'rung-parallax').click();
          if (step === 'errors') await choose(page, 'distant');
          await settle(page);
          await twoFrames(page);
          const bottom = await page.evaluate(
            (names) =>
              Math.max(
                ...names.map(
                  (n) =>
                    document.querySelector(`[data-region="${n}"]`).getBoundingClientRect().bottom,
                ),
              ),
            MODULES[step],
          );
          expect(bottom).toBeLessThanOrEqual(vp.height);
          const hidden = await page.evaluate(
            (names) =>
              names.filter((n) => {
                const e = document.querySelector(`[data-region="${n}"]`);
                return !e.checkVisibility({ visibilityProperty: true });
              }),
            MODULES[step],
          );
          expect(hidden).toEqual([]);
        });
      }
    }

    test('the steps keep the object and the rung, and each shows its own things', async ({
      page,
    }) => {
      const problems = watch(page);
      await openSim(page);
      expect((await state(page)).step).toBe('ladder');
      await expect(tid(page, 'step-ladder')).toHaveAttribute('aria-pressed', 'true');
      await choose(page, 'virgo');
      await goStep(page, 'rungs');
      await tid(page, 'rung-supernovae').click();
      await goStep(page, 'errors');
      await goStep(page, 'ladder');
      const now = await state(page);
      expect([now.objectId, now.rung, now.step]).toEqual(['virgo', 'supernovae', 'ladder']);
      await expect(tid(page, 'object-select')).toHaveValue('virgo');
      // The chain lists the rungs that apply to the object, from the top down, and no others.
      const listed = await page.evaluate(() =>
        [...document.querySelectorAll('[data-testid^="chain-"]')]
          .filter((e) => e.checkVisibility({ visibilityProperty: true }))
          .map((e) => e.dataset.testid.slice(6)),
      );
      expect(listed).toEqual(['supernovae', 'cepheids', 'parallax', 'radar']);
      await expect(tid(page, 'distance-row')).toHaveCount(0);
      await expect(page.locator('[data-row="range"]')).toBeHidden();
      await expect(tid(page, 'slider-radar')).toBeHidden();
      await goStep(page, 'errors');
      await expect(tid(page, 'slider-radar')).toBeVisible();
      await expect(page.locator('[data-region="range"]')).toBeVisible();
      await expect(tid(page, 'object-select')).toBeHidden();
      await goStep(page, 'rungs');
      await expect(page.locator('[data-region="range"]')).toBeHidden();
      await expect(tid(page, 'rung-link')).toBeHidden();
      expect(problems).toEqual([]);
    });

    test('the objects are chosen on the axis, by the marker and by the select', async ({
      page,
    }) => {
      await openSim(page);
      await tid(page, 'stage').scrollIntoViewIfNeeded();
      const box = await tid(page, 'stage').boundingBox();
      // Tapping the dot of an object, a little off, takes the object.
      const x = await page.evaluate(() => window.sim022.layout().xOf(Math.log10(0.3844e9)));
      const axisY = await page.evaluate(() => window.sim022.layout().axis.y);
      await page.mouse.click(box.x + x + 6, box.y + axisY);
      expect((await state(page)).objectId).toBe('moon');
      // Tapping the name of one takes it too.
      const name = await tid(page, 'label-object-virgo').boundingBox();
      await page.mouse.click(name.x + name.width / 2, name.y + name.height / 2);
      expect((await state(page)).objectId).toBe('virgo');
      await expect(tid(page, 'object-select')).toHaveValue('virgo');
      // The select reaches every object, by the keyboard.
      for (const object of OBJECTS) {
        await chooseBySelect(page, object);
        expect((await state(page)).objectId).toBe(object);
      }
      // The marker, by keys.
      const handle = tid(page, 'marker-handle');
      await handle.focus();
      const before = await state(page);
      await page.keyboard.press('ArrowRight');
      const after = await state(page);
      expect(after.position - before.position).toBeCloseTo(0.1, 6);
      expect(after.objectId).toBeNull();
      await page.keyboard.press('Home');
      expect((await state(page)).position).toBeCloseTo(8.4, 6);
      await page.keyboard.press('End');
      expect((await state(page)).position).toBeCloseTo(26.7, 6);
      await expect(page.locator('[data-testid="object-select"] option:checked')).toHaveText(
        /miesto na osi/,
      );
    });

    test('in the step of the rungs each rung is chosen by clicking it, with its example', async ({
      page,
    }) => {
      const problems = watch(page);
      await openSim(page);
      await goStep(page, 'rungs');
      for (const rung of RUNGS) {
        await tid(page, `rung-${rung}`).click();
        expect((await state(page)).rung).toBe(rung);
        await expect(tid(page, `rung-${rung}`)).toHaveAttribute('aria-pressed', 'true');
      }
      await tid(page, 'stage').scrollIntoViewIfNeeded();
      const box = await tid(page, 'stage').boundingBox();
      const bar = await page.evaluate(() => {
        const r = window.sim022.layout().rungs.find((one) => one.id === 'parallax');
        return { x: (r.x0 + r.x1) / 2, y: (r.top + r.bottom) / 2 };
      });
      await page.mouse.click(box.x + bar.x, box.y + bar.y);
      expect((await state(page)).rung).toBe('parallax');
      await expect(tid(page, 'rung-link')).toHaveAttribute('href', '../stellar-parallax/');
      // The sentence on the marks of the instruments shows only with the parallax rung.
      await expect(tid(page, 'marks-note')).toBeVisible();
      await tid(page, 'rung-radar').click();
      await expect(tid(page, 'marks-note')).toBeHidden();
      await tid(page, 'rung-supernovae').click();
      await expect(tid(page, 'rung-link')).toBeHidden();
      expect(problems).toEqual([]);
    });

    test('in the step of the errors the sliders move the numbers, the range and the rates', async ({
      page,
    }) => {
      const problems = watch(page);
      await openSim(page);
      await goStep(page, 'errors');
      await setRange(tid(page, 'slider-redshift'), Math.log10(10));
      const moved = await state(page);
      expect(moved.sigmas[4]).toBeCloseTo(10, 6);
      expect(moved.rate.high).toBeGreaterThan(moved.rate.low);
      await expect(tid(page, 'label-unc-redshift')).toContainText('%');
      await expect(tid(page, 'label-unc-radar')).toBeVisible();
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
      expect(problems).toEqual([]);
    });

    test('the numeric panels keep their place whatever the distance', async ({ page }) => {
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

  test('works from a subpath: every request stays under the prefix', async ({ page }) => {
    const problems = watch(page);
    const urls = [];
    page.on('request', (r) => urls.push(r.url()));
    await openSim(page, { base: SUBPATH_BASE });
    for (const step of STEPS) await goStep(page, step);
    expect(urls.filter((u) => !u.startsWith(SUBPATH_BASE) && !u.startsWith('data:'))).toEqual([]);
    expect(problems).toEqual([]);
  });
});
