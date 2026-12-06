import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, watch, tid } from './helpers.js';
import {
  PERIOD,
  compare,
  openSim,
  scrubTo,
  setEccentricity,
  setInterval,
  setSpeed,
  s,
} from './sim003-helpers.js';

const LABELS = ['sun', 'planet', 'perihelion', 'aphelion', 'a', 'b'];

const region = (page, name) => page.locator(`[data-region="${name}"]`).boundingBox();

/** The boxes of the labels a learner can see. */
const labelBoxes = (page) =>
  page.locator('.body-label').evaluateAll((all) =>
    all
      .filter((e) => e.checkVisibility({ visibilityProperty: true }))
      .map((e) => {
        const r = e.getBoundingClientRect();
        return { name: e.dataset.testid, x: r.x, y: r.y, right: r.right, bottom: r.bottom };
      }),
  );

for (const vp of VIEWPORTS) {
  test.describe(`SIM-003 page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('loads and runs one whole period with no console errors or failed requests', async ({
      page,
    }) => {
      const problems = watch(page);
      await openSim(page);
      await setSpeed(page, 80);
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.sim003.clock.finished, null, { timeout: 15000 });
      await expect(tid(page, 'play-toggle')).toBeDisabled();
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
      expect(problems).toEqual([]);
    });

    test('shows title, kind, scale, the orbit and its unit, in the approved order', async ({
      page,
    }) => {
      await openSim(page);
      await expect(page).toHaveTitle(SK['sim003.title']);
      await expect(page.locator('h1')).toHaveText(SK['sim003.title']);
      await expect(page.locator('[data-region="kind"]')).toHaveText(SK['sim003.kind']);
      await expect(page.locator('[data-region="scale"]')).toHaveText(SK['sim003.scale']);
      await expect(page.locator('[data-region="orbit"]')).toHaveText(
        s('orbit', { days: '365.26', squareAu: `${SK['sim003.unit.au']}²` }),
      );
      const order = ['title', 'kind', 'scale', 'orbit', 'stage'];
      for (let i = 1; i < order.length; i++) {
        const above = await region(page, order[i - 1]);
        const below = await region(page, order[i]);
        expect(below.y, order[i]).toBeGreaterThanOrEqual(above.y + above.height - 0.5);
      }
    });

    test('lays out the module and the explanation', async ({ page }) => {
      await openSim(page);
      const stage = await region(page, 'stage');
      const playback = await region(page, 'playback');
      const params = await region(page, 'params');
      const panel = await region(page, 'panel');
      const comparison = await region(page, 'comparison');
      const timescale = await region(page, 'timescale');
      const explanation = await region(page, 'explanation');
      expect(Math.abs(stage.width - stage.height)).toBeLessThanOrEqual(1);
      expect(params.y).toBeGreaterThan(playback.y);
      expect(panel.y).toBeGreaterThan(params.y);
      expect(comparison.y).toBeGreaterThan(panel.y);
      if (vp.width >= 1024) {
        expect(playback.x).toBeGreaterThanOrEqual(stage.x + stage.width);
        expect(timescale.y).toBeGreaterThanOrEqual(stage.y + stage.height);
        expect(explanation.width).toBeGreaterThan(stage.width + playback.width);
      } else {
        expect(playback.y).toBeGreaterThanOrEqual(stage.y + stage.height);
        expect(timescale.y).toBeGreaterThan(comparison.y);
      }
      expect(explanation.y).toBeGreaterThanOrEqual(comparison.y + comparison.height);
      const wider = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(wider).toBeLessThanOrEqual(0);
    });

    // SIM-003.9, in the real page: several eccentricities with both ends, both ends of the
    // interval. The unit test of the renderer covers every step of the slider.
    test('keeps orbit, sectors, bodies and labels in the stage (SIM-003.9)', async ({ page }) => {
      await openSim(page);
      const report = await page.evaluate((period) => {
        const { session, layout } = window.sim003;
        const stage = document.querySelector('[data-testid="stage"]');
        const failures = [];
        let cases = 0;
        for (const e of [0, 0.01, 0.15, 0.33, 0.5, 0.65, 0.79, 0.8]) {
          for (const days of [15, 90]) {
            session.setEccentricity(e);
            session.setIntervalDays(days);
            for (let k = 0; k <= 8; k++) {
              session.scrub((k * period) / 8);
              const frame = stage.getBoundingClientRect();
              const now = layout();
              const bodies = [now.sun, now.planet].flatMap((b) => [
                { x: b.x - b.radius, y: b.y - b.radius },
                { x: b.x + b.radius, y: b.y + b.radius },
              ]);
              const points = [
                ...now.orbit,
                ...now.sectors.a.points,
                ...now.sectors.b.points,
                ...bodies,
              ];
              for (const label of document.querySelectorAll('.body-label')) {
                if (!label.checkVisibility({ visibilityProperty: true })) continue;
                const r = label.getBoundingClientRect();
                points.push(
                  { x: r.left - frame.left, y: r.top - frame.top },
                  { x: r.right - frame.left, y: r.bottom - frame.top },
                );
              }
              const xs = points.map((p) => p.x);
              const ys = points.map((p) => p.y);
              cases += 1;
              const inside =
                Math.min(...xs) >= -0.01 &&
                Math.min(...ys) >= -0.01 &&
                Math.max(...xs) <= frame.width + 0.01 &&
                Math.max(...ys) <= frame.height + 0.01;
              if (!inside || points.length < 2000) failures.push(`e=${e} ${days} d k=${k}`);
            }
          }
        }
        return { cases, failures };
      }, PERIOD);
      expect(report).toEqual({ cases: 144, failures: [] });
    });

    // Amendment A26: a label never moves against the thing it names, and never leaves the stage.
    test('labels name what they stand by, keep their place by it and stay in the stage', async ({
      page,
    }) => {
      await openSim(page);
      for (const name of LABELS) {
        await expect(tid(page, `label-${name}`)).toHaveText(SK[`sim003.label.${name}`]);
      }
      const first = {};
      for (const [e, days] of [0, 0.5, 0.8].flatMap((e) => [15, 90].map((d) => [e, d]))) {
        await setEccentricity(page, e);
        await setInterval(page, days);
        for (let k = 0; k <= 16; k++) {
          await scrubTo(page, (k * PERIOD) / 16);
          const stage = await tid(page, 'stage').boundingBox();
          const anchors = await page.evaluate(() => {
            const { layout } = window.sim003;
            const frame = document.querySelector('[data-testid="stage"]').getBoundingClientRect();
            const { sun, planet, perihelion, aphelion, sectors } = layout();
            const marks = { a: sectors.a.mark, b: sectors.b.mark };
            const points = { sun, planet, perihelion, aphelion, ...marks };
            return Object.fromEntries(
              Object.entries(points).map(([n, p]) => [n, { x: frame.x + p.x, y: frame.y + p.y }]),
            );
          });
          const all = await labelBoxes(page);
          expect(all).toHaveLength(e === 0 ? LABELS.length - 2 : LABELS.length);
          for (const box of all) {
            const name = box.name.replace('label-', '');
            const where = `e=${e} ${days} d k=${k}: ${name}`;
            expect(box.x, where).toBeGreaterThanOrEqual(stage.x - 0.01);
            expect(box.right, where).toBeLessThanOrEqual(stage.x + stage.width + 0.01);
            expect(box.y, where).toBeGreaterThanOrEqual(stage.y - 0.01);
            expect(box.bottom, where).toBeLessThanOrEqual(stage.y + stage.height + 0.01);
            const offset = [box.x - anchors[name].x, box.y - anchors[name].y];
            first[name] ??= offset;
            expect(Math.abs(offset[0] - first[name][0]), where).toBeLessThan(0.1);
            expect(Math.abs(offset[1] - first[name][1]), where).toBeLessThan(0.1);
          }
        }
      }
    });

    test('at e = 0 there is no perihelion or aphelion label, and the page says why', async ({
      page,
    }) => {
      await openSim(page);
      await expect(tid(page, 'circle-note')).toBeHidden();
      await setEccentricity(page, 0);
      await expect(tid(page, 'circle-note')).toBeVisible();
      await expect(tid(page, 'circle-note')).toHaveText(SK['sim003.circle']);
      await expect(tid(page, 'label-perihelion')).toBeHidden();
      await expect(tid(page, 'label-aphelion')).toBeHidden();
      await expect(tid(page, 'label-a')).toBeVisible();
    });

    test('the comparison offers its button once both areas are swept, then answers', async ({
      page,
    }) => {
      const problems = watch(page);
      await openSim(page);
      const button = tid(page, 'compare');
      const equals = tid(page, 'comparison-equals');
      await expect(page.getByRole('region', { name: SK['sim003.compare.name'] })).toBeVisible({
        timeout: 2000,
      });
      await expect(page.locator('[data-region="comparison"] :is(h2, h3, p.muted)')).toHaveCount(0);
      await expect(button).toHaveText(SK['sim003.compare.button']);
      await expect(button).toBeDisabled();
      await expect(equals).toBeHidden();
      await expect(tid(page, 'cmp-area-a')).toBeHidden();
      // Amendment A24: the values come with the equals sign, the letters are there all along.
      const values = [tid(page, 'cmp-area-a'), tid(page, 'cmp-area-b')];
      const letters = async () => {
        await expect(page.locator('[data-column="a"] strong')).toHaveText(SK['sim003.label.a']);
        await expect(page.locator('[data-column="b"] strong')).toHaveText(SK['sim003.label.b']);
        for (const value of values) await expect(value).toBeHidden();
      };
      await letters();
      await scrubTo(page, PERIOD / 2);
      await letters();
      await expect(button).toBeDisabled();
      await scrubTo(page, PERIOD);
      await letters();
      await expect(button).toBeEnabled();
      await button.click();
      await page.waitForFunction(() => window.sim003.session.getState().comparison.progress > 0);
      await letters();
      await expect(button).toBeHidden();
      await expect(equals).toBeVisible({ timeout: 5000 });
      for (const value of values) {
        await expect(value).toBeVisible();
        await expect(value).toHaveText(`0.447\u00a0${SK['sim003.unit.au']}²`);
      }
      await expect(equals).toHaveText(SK['sim003.compare.equals']);
      await expect(
        page.getByRole('img', { name: SK['sim003.compare.equalsLabel'], exact: true }),
      ).toBeVisible();
      // The labels and values stay under their rectangles, the sign between them.
      const [drawing, a, sign, b] = await Promise.all(
        ['comparison-canvas', 'cmp-area-a', 'comparison-equals', 'cmp-area-b'].map((id) =>
          tid(page, id).boundingBox(),
        ),
      );
      expect(a.y).toBeGreaterThanOrEqual(drawing.y + drawing.height - 0.5);
      expect(sign.x).toBeGreaterThan(a.x + a.width / 2);
      expect(sign.x + sign.width).toBeLessThan(b.x + b.width / 2);
      expect(sign.y + sign.height).toBeLessThanOrEqual(drawing.y + drawing.height + 0.5);
      expect(problems).toEqual([]);
    });
  });
}

test('the home page lists the simulation with the published ones and leads to it', async ({
  page,
}) => {
  const problems = watch(page);
  await page.goto('site/index.html');
  const published = page.getByRole('list', { name: SK['landing.group.published'], exact: true });
  const link = published.locator('a[href="simulations/kepler-second-law/"]');
  await expect(link).toHaveText(SK['landing.link.sim003'], { timeout: 2000 });
  await link.click();
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await expect(tid(page, 'eccentricity')).toBeVisible();
  expect(problems).toEqual([]);
});

// Amendment A12 of epic E1.4: on the phone the two sliders of the orbit have a row each.
test.describe('SIM-003 orbit sliders on the phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const reducedMotion of [false, true]) {
    test(`are stacked with their labels on one line, reduced motion ${reducedMotion}`, async ({
      page,
    }) => {
      await openSim(page, { reducedMotion });
      for (const family of [null, "Verdana, 'DejaVu Sans', sans-serif"]) {
        if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
        const rows = [];
        for (const id of ['eccentricity', 'interval']) {
          const label = page.locator(`label[for="${id}"]`);
          const lines = await label.evaluate(
            (e) => e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight),
          );
          expect(lines, `${id} ${family ?? 'system font'}`).toBeLessThan(1.5);
          rows.push(await tid(page, id).boundingBox());
        }
        const params = await region(page, 'params');
        const [above, below] = rows;
        expect(below.y).toBeGreaterThanOrEqual(above.y + above.height);
        for (const row of rows) expect(Math.abs(row.width - params.width)).toBeLessThanOrEqual(1);
      }
    });
  }
});

// Amendment A11 of epic E1.4: the card under the stage holds a sentence at every eccentricity,
// the apsides on an ellipse and the circle note at e = 0, both in one place.
for (const vp of VIEWPORTS) {
  test.describe(`SIM-003 time-scale card at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const family of [null, "Verdana, 'DejaVu Sans', sans-serif"]) {
      const font = family ? 'a wide font' : 'the system font';
      test(`has no empty line, and the circle note moves nothing, ${font}`, async ({ page }) => {
        await openSim(page);
        if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
        const ellipse = tid(page, 'apsides-note');
        const circle = tid(page, 'circle-note');
        const measure = async (shown) => {
          await page.evaluate(() => window.scrollTo(0, 0));
          const spare = await shown.evaluate((note) => {
            const card = note.closest('[data-region="timescale"]');
            const inner =
              card.getBoundingClientRect().bottom -
              parseFloat(getComputedStyle(card).paddingBottom);
            const line = parseFloat(getComputedStyle(note).lineHeight);
            const range = document.createRange();
            range.selectNodeContents(note);
            return (inner - range.getBoundingClientRect().bottom) / line;
          });
          // Not a line is left under the sentence that shows.
          expect(spare).toBeLessThan(0.5);
          return {
            card: await region(page, 'timescale'),
            explanation: await region(page, 'explanation'),
            stage: await region(page, 'stage'),
          };
        };
        await expect(ellipse).toHaveText(SK['sim003.apsides'] ?? 'missing', { timeout: 2000 });
        await expect(circle).toBeHidden();
        const base = await measure(ellipse);
        await setEccentricity(page, 0);
        await expect(circle).toBeVisible();
        await expect(ellipse).toBeHidden();
        expect(await measure(circle)).toEqual(base);
        await setEccentricity(page, 0.8);
        await expect(ellipse).toBeVisible();
        expect(await measure(ellipse)).toEqual(base);
      });
    }
  });
}

// Amendments A16 and A19 of epic E1.4: the drawing of the comparison and its button.
for (const vp of VIEWPORTS) {
  test.describe(`SIM-003 comparison drawing at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    /** How many pixels are drawn inside a part of the drawing, given as a box of the page. */
    const drawnIn = (page, part) =>
      tid(page, 'comparison-canvas').evaluate((canvas, box) => {
        const frame = canvas.getBoundingClientRect();
        const k = canvas.width / frame.width;
        const left = Math.round((box.x - frame.x - window.scrollX) * k);
        const top = Math.round((box.y - frame.y - window.scrollY) * k);
        const data = canvas
          .getContext('2d')
          .getImageData(left, top, Math.round(box.width * k), Math.round(box.height * k)).data;
        let drawn = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] > 0) drawn += 1;
        return drawn;
      }, part);

    // Owner review 2026-12-05 (chore c10): an area appears as it is swept, never before.
    test('draws no outline of a sector before it is swept, each appears as it is swept', async ({
      page,
    }) => {
      await openSim(page);
      const frame = await tid(page, 'comparison-canvas').boundingBox();
      const left = { x: frame.x, y: frame.y, width: frame.width / 2, height: frame.height };
      const right = { ...left, x: frame.x + frame.width / 2 };
      expect(await drawnIn(page, left)).toBe(0);
      expect(await drawnIn(page, right)).toBe(0);
      await scrubTo(page, PERIOD / 4);
      expect(await drawnIn(page, left)).toBeGreaterThan(0);
      expect(await drawnIn(page, right)).toBe(0);
      await scrubTo(page, PERIOD);
      expect(await drawnIn(page, left)).toBeGreaterThan(0);
      expect(await drawnIn(page, right)).toBeGreaterThan(0);
    });

    test('has the button under the sectors, where the rectangles come to lie', async ({ page }) => {
      await openSim(page);
      const button = tid(page, 'compare');
      for (const [e, days] of [
        [0, 90],
        [0.33, 90],
        [0.8, 15],
      ]) {
        await setEccentricity(page, e);
        await setInterval(page, days);
        await scrubTo(page, PERIOD);
        await page.evaluate(() => window.scrollTo(0, 0));
        const frame = await tid(page, 'comparison-canvas').boundingBox();
        const box = await button.boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.y).toBeGreaterThan(frame.y);
        expect(box.y + box.height).toBeLessThanOrEqual(frame.y + frame.height);
        expect(Math.abs(box.x + box.width / 2 - (frame.x + frame.width / 2))).toBeLessThan(1);
        // No sector reaches the button.
        expect(await drawnIn(page, box), `e=${e} ${days} d`).toBe(0);
        await compare(page);
        const row = {
          x: frame.x,
          y: box.y,
          width: frame.width,
          height: frame.y + frame.height - box.y,
        };
        expect(await drawnIn(page, row), `e=${e} ${days} d`).toBeGreaterThan(100);
      }
    });

    test('centres each label and value under its rectangle', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, PERIOD);
      await compare(page);
      const offsets = await page.evaluate(async () => {
        const { comparisonLayout } = await import('../../lib/render/kepler-scene.js');
        const frame = document.querySelector('[data-testid="comparison-canvas"]');
        const box = frame.getBoundingClientRect();
        const layout = comparisonLayout(window.sim003.session.getState(), {
          width: frame.clientWidth,
          height: frame.clientHeight,
        });
        return ['a', 'b'].map((name) => {
          // The written characters, not the boxes kept for them.
          const column = document.querySelector(`[data-column="${name}"]`);
          const texts = document.createTreeWalker(column, NodeFilter.SHOW_TEXT);
          const rects = [];
          while (texts.nextNode()) {
            if (!texts.currentNode.textContent.trim()) continue;
            const range = document.createRange();
            range.selectNodeContents(texts.currentNode);
            rects.push(...range.getClientRects());
          }
          const left = Math.min(...rects.map((r) => r.left));
          const right = Math.max(...rects.map((r) => r.right));
          const { target } = layout[name];
          return (left + right) / 2 - (box.left + target.x + target.width / 2);
        });
      });
      for (const offset of offsets) expect(Math.abs(offset)).toBeLessThan(2);
    });

    test('gives the drawing the whole width of its box', async ({ page }) => {
      await openSim(page);
      const card = await region(page, 'comparison');
      const frame = await tid(page, 'comparison-canvas').boundingBox();
      if (vp.width >= 1024) {
        expect(frame.width).toBeGreaterThan(card.width - 30);
        expect(frame.height).toBeGreaterThanOrEqual(195);
      } else {
        expect(frame.width).toBeGreaterThanOrEqual(Math.min(card.width - 36, 416) - 1);
      }
    });

    test('moves and resizes nothing from the press to the end', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, PERIOD);
      const measure = async () => {
        await page.evaluate(() => window.scrollTo(0, 0));
        return Promise.all(
          ['stage', 'panel', 'comparison', 'timescale', 'explanation'].map((n) => region(page, n)),
        );
      };
      const before = await measure();
      await tid(page, 'compare').click();
      await page.waitForFunction(() => window.sim003.session.getState().comparison.progress > 0);
      expect(await measure()).toEqual(before);
      await expect(tid(page, 'comparison-equals')).toBeVisible({ timeout: 5000 });
      expect(await measure()).toEqual(before);
    });
  });
}

// Amendment A13 of epic E1.4: with reduced motion the module fits a wide window as it does
// without, also in a wide font and in the states whose words differ.
for (const vp of VIEWPORTS.filter((v) => v.width >= 1024)) {
  test.describe(`SIM-003 fit at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    const MODULE = [
      'title',
      'kind',
      'scale',
      'orbit',
      'stage',
      'playback',
      'params',
      'panel',
      'comparison',
      'timescale',
    ];
    const lowest = (page) =>
      page.evaluate(
        (names) =>
          Math.max(
            ...names.map(
              (n) => document.querySelector(`[data-region="${n}"]`).getBoundingClientRect().bottom,
            ),
          ),
        MODULE,
      );

    for (const reducedMotion of [false, true]) {
      test(`leaves the module in the window, reduced motion ${reducedMotion}`, async ({ page }) => {
        await openSim(page, { reducedMotion });
        for (const family of [null, "Verdana, 'DejaVu Sans', sans-serif"]) {
          if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
          for (const [e, time] of [
            [0.5, 0],
            [0.5, PERIOD],
            [0, PERIOD],
            [0.8, PERIOD / 4],
          ]) {
            await setEccentricity(page, e);
            await scrubTo(page, time);
            expect(await lowest(page), `${family ?? 'system font'} e=${e}`).toBeLessThanOrEqual(
              vp.height,
            );
            if (time === PERIOD) {
              await compare(page);
              expect(await lowest(page), `compared e=${e}`).toBeLessThanOrEqual(vp.height);
            }
          }
        }
      });
    }

    test('is as tall with reduced motion as without, the step beside the time', async ({
      page,
    }) => {
      await openSim(page);
      const plain = await lowest(page);
      await openSim(page, { reducedMotion: true });
      expect(await lowest(page)).toBe(plain);
      const scrub = await tid(page, 'scrub').boundingBox();
      const step = await tid(page, 'step').boundingBox();
      expect(step.x).toBeGreaterThanOrEqual(scrub.x + scrub.width);
      expect(step.y).toBeLessThan(scrub.y + scrub.height);
      expect(step.height).toBeGreaterThanOrEqual(44);
      await tid(page, 'scrub').focus();
      await page.keyboard.press('Tab');
      await expect(tid(page, 'step')).toBeFocused();
    });
  });
}
