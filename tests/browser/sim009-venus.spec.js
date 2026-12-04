// The Venus scene of SIM-009 (SIM-009.12 to .19, amendment A17).
import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, SK, boxes, watch, tid } from './helpers.js';
import {
  DAY,
  VENUS_CANVASES,
  VENUS_MODULE,
  VENUS_REGIONS,
  VENUS_VIEWS,
  FONTS,
  below,
  useFont,
  openSim,
  openVenus,
  clock,
  state,
  scrubTo,
  setSpeed,
  shownRegions,
  snapshot,
  survey,
  value,
  text,
} from './sim009-helpers.js';

/** One synodic period from the published periods, d, worked out apart from the model. */
const CYCLE = 1 / (1 / 224.701 - 1 / 365.256);
/** The scrub has 584 steps over the cycle. */
const STEP = (CYCLE / 584) * DAY;
const toStep = (page, n) => scrubTo(page, n * STEP);
const ROWS = [
  ['time', 'panel.time', 'units.day'],
  ['angle', 'panel.angleVenus', 'units.degree'],
  ['litHelio', 'panel.litHelio', 'sim009.unit.percent'],
  ['litGeo', 'panel.litPtolemy', 'sim009.unit.percent'],
  ['size', 'panel.size', 'sim009.unit.percent'],
];
const SOURCES = [
  'https://catalogue.museogalileo.it/indepth/PhasesVenus.html',
  'https://brunelleschi.imss.fi.it/esplora/cannocchiale/dswmedia/simula/esimula1_3_st.html',
  'https://www.physics.unlv.edu/~jeffery/astro/ptolemy/venus_phases.html',
  'https://www.mhs.ox.ac.uk/tycho/image44a.html',
];
const GALILEO = 'https://exhibits.lib.lehigh.edu/exhibits/show/heavenlyspheres/galileo/saggiatore';

const values = async (page) => {
  const out = {};
  for (const [row] of ROWS) out[row] = await value(page, row).textContent();
  return out;
};

for (const vp of VIEWPORTS) {
  test.describe(`SIM-009 Venus scene at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('is chosen by the scene switch, with its own parts and statements', async ({ page }) => {
      const problems = watch(page);
      await openSim(page);
      await expect(tid(page, 'scene-mars')).toHaveAttribute('aria-pressed', 'true');
      await tid(page, 'scene-venus').click();
      await expect(tid(page, 'scene-venus')).toHaveAttribute('aria-pressed', 'true');
      await expect(tid(page, 'scene-mars')).toHaveAttribute('aria-pressed', 'false');
      await expect(tid(page, 'scene-mars')).toHaveText(text('scene.mars'));
      await expect(tid(page, 'scene-venus')).toHaveText(text('scene.venus'));
      expect(await shownRegions(page)).toEqual(VENUS_REGIONS);
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped', rate: 20 * DAY });
      await expect(page.locator('[data-region="scale"]')).toHaveText(text('scale.venus'));
      await expect(page.locator('[data-region="view-helio"] h2')).toHaveText(text('view.helio'));
      await expect(page.locator('[data-region="view-geo"] h2')).toHaveText(text('view.ptolemy'));
      for (const model of ['helio', 'geo']) {
        const scope = page.locator(`[data-region="scope-${model}"]`);
        await expect(scope.locator('h3')).toHaveText([
          text('view.telescope'),
          text('strip.heading'),
        ]);
        await expect(scope.locator('.strip-days span')).toHaveText([
          '0',
          '73',
          '146',
          '219',
          '292',
          '365',
          '438',
          '511',
          '584',
        ]);
        await expect(tid(page, `label-${model}-venus`)).toHaveText(text('label.venus'));
        await expect(tid(page, `label-${model}-mars`)).toBeHidden();
      }
      for (const hidden of ['trace-switch', 'show', 'sky-helio', 'sky-geo']) {
        await expect(tid(page, hidden)).toBeHidden();
      }
      const legend = page.locator('[data-region="legend"]');
      await expect(legend).toContainText(text('venus.orientation'));
      await expect(legend).toContainText(text('venus.glare'));
      await expect(legend).toContainText(text('strip.note'));
      await expect(page.locator('[data-region="panel"]')).toContainText(text('venus.sizeNote'));
      for (const canvas of VENUS_CANVASES) {
        await expect(tid(page, canvas)).toHaveAttribute('role', 'img');
        await expect(tid(page, canvas)).toHaveAttribute('aria-label', /\p{L}/u);
      }
      expect(problems).toEqual([]);
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
    });

    test('says what was observed and what it settled, with the sources', async ({ page }) => {
      await openVenus(page);
      const observed = page.locator('[data-region="observed"]');
      await expect(observed.locator('h2')).toHaveText(text('observed.heading'));
      await expect(observed).toContainText(text('observed.phases'));
      await expect(observed).toContainText(text('observed.letter'));
      await expect(tid(page, 'link-galileo')).toHaveAttribute('href', GALILEO);
      await expect(tid(page, 'link-galileo')).toHaveText(text('observed.link'));
      const explanation = page.locator('[data-region="explanation"]');
      for (const key of ['explain.venus', 'explain.settled', 'venus.reflect', 'venus.deferent']) {
        await expect(explanation).toContainText(text(key));
      }
      await expect(explanation).not.toContainText(text('explain.copernicus'), {
        useInnerText: true,
      });
      const links = explanation.locator('a[href^="https://"]:visible');
      expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual(
        SOURCES,
      );
    });

    test('shows the values of both models, and moves nothing when they change', async ({
      page,
    }) => {
      await openVenus(page);
      for (const [row, label, unit] of ROWS) {
        await expect(page.locator(`[data-row="${row}"] .label`)).toHaveText(text(label));
        await expect(page.locator(`[data-row="${row}"] .unit`)).toHaveText(
          unit.startsWith('sim009') ? '%' : SK[unit],
        );
      }
      expect(await values(page)).toEqual({
        time: '0',
        angle: '0.0',
        litHelio: '100',
        litGeo: '0',
        size: '16',
      });
      const measure = async () => {
        await page.evaluate(() => window.scrollTo(0, 0));
        return boxes(page);
      };
      const first = await measure();
      // Step 221 is day 220.97: lit 28.49 % in Ptolemy's arrangement, worked out apart from
      // the model (the disc of day 219 in the strip has 28.87 %).
      await toStep(page, 221);
      expect(await values(page)).toEqual({
        time: '221',
        angle: '46.3',
        litHelio: '50',
        litGeo: '28',
        size: '40',
      });
      expect(await measure()).toEqual(first);
      await toStep(page, 292);
      expect(await values(page)).toEqual({
        time: '292',
        angle: '0.0',
        litHelio: '0',
        litGeo: '0',
        size: '100',
      });
      expect(await measure()).toEqual(first);
    });

    test('draws a different disc for each model, of one size', async ({ page }) => {
      await openVenus(page);
      const picture = (id) => tid(page, id).evaluate((c) => c.toDataURL());
      for (const n of [0, 100, 400]) {
        await toStep(page, n);
        expect(await picture('scope-helio'), `${n}`).not.toBe(await picture('scope-geo'));
      }
      await toStep(page, 292);
      expect(await picture('scope-helio')).toBe(await picture('scope-geo'));
    });

    test('lays out in the same columns, the discs and strips under the models', async ({
      page,
    }) => {
      await openVenus(page);
      const r = await page.evaluate((ids) => {
        const box = (e) => e.getBoundingClientRect().toJSON();
        const out = {};
        for (const e of document.querySelectorAll('[data-region]')) out[e.dataset.region] = box(e);
        for (const id of ids) out[id] = box(document.querySelector(`canvas[data-testid="${id}"]`));
        return out;
      }, VENUS_CANVASES);
      for (const [view, model, scope, strip] of [
        ['view-helio', 'stage', 'scope-helio', 'strip-helio'],
        ['view-geo', 'geo', 'scope-geo', 'strip-geo'],
      ]) {
        expect(Math.abs(r[model].width - r[model].height), view).toBeLessThan(1);
        expect(r[scope].top).toBeGreaterThanOrEqual(r[model].bottom);
        expect(r[strip].top).toBeGreaterThanOrEqual(r[scope].bottom);
        for (const part of [scope, strip]) {
          expect(Math.abs(r[part].width - r[model].width), part).toBeLessThan(1);
        }
      }
      expect(Math.abs(r['scope-helio'].height - r['scope-geo'].height)).toBeLessThan(1);
      if (vp.width >= 1024) {
        // The two models, their discs and their strips stand level, however long a heading.
        for (const [a, b] of [
          ['stage', 'geo'],
          ['scope-helio', 'scope-geo'],
          ['strip-helio', 'strip-geo'],
        ]) {
          expect(Math.abs(r[a].top - r[b].top), a).toBeLessThan(1);
        }
        const headings = await page
          .locator('.views h2')
          .evaluateAll((all) => all.map((e) => e.getBoundingClientRect().top));
        expect(Math.abs(headings[0] - headings[1]), 'headings').toBeLessThan(1);
        expect(r['view-geo'].left).toBeGreaterThanOrEqual(r['view-helio'].right);
        expect(r.side.left).toBeGreaterThanOrEqual(r['view-geo'].right);
        expect(r.stage.width).toBeGreaterThan(0);
        expect(r.side.width).toBeGreaterThanOrEqual(399);
      } else {
        expect(r['view-geo'].top).toBeGreaterThanOrEqual(r['view-helio'].bottom);
        expect(r.side.top).toBeGreaterThanOrEqual(r['view-geo'].bottom);
      }
      expect(r.observed.top).toBeGreaterThanOrEqual(r.side.bottom);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test('fits the wide windows in both fonts, with and without reduced motion', async ({
      page,
    }) => {
      test.skip(vp.width < 1024, 'narrow windows scroll by design');
      for (const reducedMotion of [false, true]) {
        for (const family of FONTS) {
          await openVenus(page, { reducedMotion });
          await useFont(page, family);
          const low = await below(page, VENUS_MODULE, vp.height);
          expect(low, `reduced motion ${reducedMotion}, ${family ?? 'system font'}`).toEqual([]);
          // Nothing is bought by making the pictures smaller.
          const stage = await tid(page, 'stage').boundingBox();
          expect(stage.width).toBeGreaterThanOrEqual(vp.width >= 1440 ? 393 : 265);
          const scope = await tid(page, 'scope-helio').boundingBox();
          expect(scope.height).toBeGreaterThanOrEqual(210);
          expect(Math.abs(scope.width - stage.width)).toBeLessThan(1);
        }
      }
    });

    test('sets what was observed over the full width, directly above the explanation', async ({
      page,
    }) => {
      await openVenus(page);
      const r = await page.evaluate(() => {
        const out = {};
        for (const e of document.querySelectorAll('[data-region]')) {
          const s = getComputedStyle(e);
          out[e.dataset.region] = {
            ...e.getBoundingClientRect().toJSON(),
            look: [s.borderTopWidth, s.borderTopStyle, s.backgroundColor],
          };
        }
        return out;
      });
      for (const name of ['view-helio', 'view-geo', 'side']) {
        expect(r.observed.top, name).toBeGreaterThanOrEqual(r[name].bottom);
      }
      expect(r.explanation.top).toBeGreaterThanOrEqual(r.observed.bottom);
      expect(r.explanation.top - r.observed.bottom).toBeLessThanOrEqual(16);
      expect(Math.abs(r.observed.width - r.explanation.width)).toBeLessThan(1);
      expect(Math.abs(r.observed.left - r.explanation.left)).toBeLessThan(1);
      expect(r.observed.look).toEqual(['1px', 'solid', 'rgb(23, 34, 54)']);
      expect(r.observed.look).toEqual(r.explanation.look);
    });

    test('keeps every body and label in frame, each label at one offset', async ({ page }) => {
      await openVenus(page);
      const strays = [];
      const seen = new Map();
      for (let days = 0; days <= 584; days += 8) {
        const result = await survey(page, days, { scene: 'venus' }, VENUS_VIEWS);
        strays.push(...result.strays.map((s) => `${days} ${s}`));
        for (const [name, offset] of Object.entries(result.offsets)) {
          seen.set(name, [...(seen.get(name) ?? []), offset]);
        }
      }
      expect(strays).toEqual([]);
      expect(seen.size).toBe(8);
      for (const [name, offsets] of seen) {
        for (const i of [0, 1]) {
          const along = offsets.map((o) => o[i]);
          expect(Math.max(...along) - Math.min(...along), name).toBeLessThan(0.1);
        }
      }
    });

    test('plays, pauses, finishes; reset returns to Mars with all restored', async ({ page }) => {
      await openSim(page);
      const initial = await snapshot(page);
      await tid(page, 'scene-venus').click();
      const toggle = tid(page, 'play-toggle');
      await toggle.click();
      await page.waitForFunction((d) => window.sim009.clock.time > d, DAY);
      await toggle.click();
      const frozen = (await clock(page)).time;
      await page.waitForTimeout(120);
      expect((await clock(page)).time).toBe(frozen);
      await setSpeed(page, 40);
      await toStep(page, 570);
      await toggle.click();
      await page.waitForFunction(() => window.sim009.clock.finished, null, { timeout: 5000 });
      await expect(toggle).toBeDisabled();
      expect((await state(page)).phase).toBe('finished');
      await expect(value(page, 'time')).toHaveText('584');
      await tid(page, 'reset').click();
      await expect(tid(page, 'scene-mars')).toHaveAttribute('aria-pressed', 'true');
      expect(await snapshot(page)).toEqual(initial);
    });

    test('starts each scene at day 0 when the switch chooses it', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, 200 * DAY);
      await tid(page, 'scene-venus').click();
      expect((await clock(page)).time).toBe(0);
      await toStep(page, 300);
      await tid(page, 'scene-mars').click();
      expect(await clock(page)).toMatchObject({ time: 0, rate: 10 * DAY });
      await expect(value(page, 'motion')).toHaveText(text('motion.direct'));
      await expect(tid(page, 'label-sky-helio-mars')).toBeVisible();
    });

    test('switches its labels off and on again', async ({ page }) => {
      await openVenus(page);
      const labels = page.locator('[data-region="stage"] .body-label:visible');
      await expect(labels).toHaveCount(8);
      await tid(page, 'labels-switch').click();
      await expect(labels).toHaveCount(0);
      await tid(page, 'labels-switch').click();
      await expect(labels).toHaveCount(8);
    });

    test('is reached and operated by keyboard', async ({ page }) => {
      await openSim(page);
      await tid(page, 'scene-venus').press('Enter');
      const order = ['reset', 'play-toggle', 'speed', 'scrub', 'labels-switch', 'link-galileo'];
      await tid(page, 'scene-venus').focus();
      const seen = [];
      for (let i = 0; i < order.length; i++) {
        await page.keyboard.press('Tab');
        seen.push(await page.evaluate(() => document.activeElement?.dataset?.testid));
      }
      expect(seen).toEqual(order);
    });

    test('with reduced motion nothing moves alone; steps visit the instants', async ({ page }) => {
      await openVenus(page, { reducedMotion: true });
      await page.waitForTimeout(200);
      expect((await clock(page)).time).toBe(0);
      const step = tid(page, 'step');
      for (const days of ['221', '292', '363', '584']) {
        await step.click();
        await expect(value(page, 'time')).toHaveText(days);
      }
      await expect(step).toBeDisabled();
    });

    test('works from a subpath', async ({ page }) => {
      const problems = watch(page);
      await openVenus(page, { base: SUBPATH_BASE });
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.sim009.clock.time > 0);
      expect(problems).toEqual([]);
    });
  });
}

test('SIM-009 Venus frames are identical from run to run', async ({ browser, baseURL }) => {
  const runs = [];
  for (let run = 0; run < 2; run++) {
    const context = await browser.newContext({ baseURL, viewport: { width: 1024, height: 768 } });
    const page = await context.newPage();
    await openSim(page);
    if (run === 1) await scrubTo(page, 150 * DAY);
    runs.push(
      await page.evaluate(
        (day) =>
          [100, 400].map((d) => ({
            state: window.sim009.renderFrame({ scene: 'venus', offset: d * day }, 60, 60),
            pictures: [...document.querySelectorAll('canvas')]
              .filter((c) => c.checkVisibility())
              .map((c) => c.toDataURL()),
          })),
        DAY,
      ),
    );
    await context.close();
  }
  expect(runs[1]).toEqual(runs[0]);
  expect(runs[0][0].pictures).toHaveLength(6);
  expect(runs[0][0].pictures).not.toEqual(runs[0][1].pictures);
});
