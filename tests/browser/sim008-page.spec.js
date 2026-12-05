import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, watch, tid } from './helpers.js';
import {
  FONTS,
  LABELS,
  NNBSP,
  PRESETS,
  choose,
  lowest,
  openSim,
  place,
  region,
  text,
  weigh,
} from './sim008-helpers.js';

/** Every state worth looking at: each preset and mass, the source at nine places. */
const survey = (page) =>
  page.evaluate((presets) => {
    const { session, layout } = window.sim008;
    const failures = [];
    const offsets = {};
    let cases = 0;
    for (const preset of presets) {
      session.choose(preset);
      for (const mass of [0.25, 1, 4]) {
        session.setMass(mass);
        for (const offset of [-2, -1.2, -0.4, -0.15, 0, 0.1, 0.4, 1, 2]) {
          session.setOffset(offset);
          const now = layout();
          cases += 1;
          for (const [view, canvas] of [
            ['side', 'stage'],
            ['sky', 'sky'],
          ]) {
            const frame = document
              .querySelector(`[data-testid="${canvas}"]`)
              .getBoundingClientRect();
            const out = (x, y) =>
              x < -0.5 || y < -0.5 || x > frame.width + 0.5 || y > frame.height + 0.5;
            const points =
              view === 'side'
                ? now.side.paths.flatMap((p) => p.points)
                : [...now.sky.outlines.upper, ...now.sky.outlines.lower];
            const here = `${preset} ${mass} ${offset} ${view}`;
            if (points.some((p) => out(p.x, p.y))) failures.push(`${here}: a point`);
            for (const label of document.querySelectorAll(`[data-testid^="label-${view}-"]`)) {
              const name = label.dataset.testid.slice(`label-${view}-`.length);
              const anchor = now[view].anchors[name];
              if (label.hidden === Boolean(anchor)) failures.push(`${here}: ${name} shown wrongly`);
              if (label.hidden) continue;
              const r = label.getBoundingClientRect();
              if (
                r.width === 0 ||
                out(r.left - frame.left, r.top - frame.top) ||
                out(r.right - frame.left, r.bottom - frame.top)
              ) {
                failures.push(`${here}: ${name} leaves its view`);
              }
              const at = [r.left - frame.left - anchor.x, r.top - frame.top - anchor.y];
              offsets[`${view}-${name}`] ??= at;
              const first = offsets[`${view}-${name}`];
              if (Math.hypot(at[0] - first[0], at[1] - first[1]) > 0.1) {
                failures.push(`${here}: ${name} left its place`);
              }
            }
          }
        }
      }
    }
    return { cases, names: Object.keys(offsets).length, failures: failures.slice(0, 8) };
  }, PRESETS);

for (const vp of VIEWPORTS) {
  test.describe(`SIM-008 page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('loads and sweeps the source with no console errors or failed requests', async ({
      page,
    }) => {
      const problems = watch(page);
      await openSim(page);
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.sim008.clock.finished, null, { timeout: 25000 });
      await expect(tid(page, 'play-toggle')).toBeDisabled();
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
      expect(problems).toEqual([]);
    });

    // SIM-008.7 and .9: what the page states near the picture.
    test('states kind, scale and assumptions above the views', async ({ page }) => {
      await openSim(page);
      await expect(page).toHaveTitle(SK['sim008.title']);
      await expect(page.locator('h1')).toHaveText(SK['sim008.title']);
      await expect(page.locator('[data-region="kind"]')).toHaveText(SK['sim008.kind']);
      const stated = {
        star: [`60${NNBSP}000${NNBSP}000`, '0.000083'],
        galaxy: [`15${NNBSP}000`, '0.32'],
        cluster: ['720', '6.9'],
      };
      for (const preset of PRESETS) {
        await choose(page, preset);
        const [factor, radius] = stated[preset];
        await expect(page.locator('[data-region="scale"]')).toHaveText(text('scale', { factor }));
        await expect(page.locator('[data-region="assumptions"]')).toHaveText(
          text('assumptions', { radius }),
        );
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      let above = 0;
      for (const name of ['title', 'kind', 'scale', 'assumptions', 'view-side']) {
        const box = await region(page, name);
        expect(box.y, name).toBeGreaterThanOrEqual(above - 0.5);
        above = box.y + box.height;
      }
    });

    // SIM-008.1 and the layout for several views.
    test('lays out the two views, the controls, the values and the explanation', async ({
      page,
    }) => {
      await openSim(page);
      const [side, sky, notes, playback, mass, presets, params, panel, explanation] =
        await Promise.all(
          [
            'view-side',
            'view-sky',
            'notes',
            'playback',
            'mass',
            'presets',
            'params',
            'panel',
            'explanation',
          ].map((n) => region(page, n)),
        );
      for (const [first, second] of [
        [playback, mass],
        [mass, presets],
        [presets, params],
        [params, panel],
      ]) {
        expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
      }
      expect(notes.y).toBeGreaterThanOrEqual(side.y + side.height);
      if (vp.width >= 1024) {
        expect(sky.x).toBeGreaterThanOrEqual(side.x + side.width);
        expect(sky.y).toBe(side.y);
        expect(playback.x).toBeGreaterThanOrEqual(sky.x + sky.width);
        expect(panel.x).toBeGreaterThanOrEqual(sky.x + sky.width);
        expect(explanation.y).toBeGreaterThanOrEqual(notes.y + notes.height);
        expect(explanation.width).toBeGreaterThan(side.width + sky.width);
      } else {
        expect(sky.y).toBeGreaterThanOrEqual(side.y + side.height);
        expect(playback.y).toBeGreaterThanOrEqual(notes.y + notes.height);
        expect(explanation.y).toBeGreaterThanOrEqual(panel.y + panel.height);
      }
      const wider = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(wider).toBeLessThanOrEqual(0);
    });

    // SIM-008.4 and PL-4.7.
    test('keeps both views and every label inside, each label at one offset', async ({ page }) => {
      await openSim(page);
      const report = await survey(page);
      expect(report).toEqual({ cases: 81, names: LABELS.length, failures: [] });
    });

    // PL-4.7, with the fonts as they are: where the learner rests, every name can be read.
    test('lays no name on another in the observer view at rest', async ({ page }) => {
      for (const reducedMotion of [false, true]) {
        await openSim(page, { reducedMotion });
        for (const family of FONTS) {
          if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
          // The ready state, then every step of reduced motion, and the start of the sweep.
          for (const offset of [-1, -0.4, 0, 0.4, 2, -2]) {
            await place(page, offset);
            expect(await crossings(page), `${family ?? 'system font'} ${offset}`).toEqual([]);
          }
        }
      }
    });

    // SIM-008.8.
    test('says of each preset what it is, and that a real lens is no point', async ({ page }) => {
      await openSim(page);
      const notes = page.locator('[data-region="notes"]');
      await expect(notes.getByText(SK['sim008.real'] ?? 'missing')).toBeVisible();
      for (const preset of PRESETS) {
        await choose(page, preset);
        await expect(tid(page, `note-${preset}`)).toBeVisible();
        await expect(tid(page, `note-${preset}`)).toHaveText(SK[`sim008.note.${preset}`]);
        for (const other of PRESETS.filter((p) => p !== preset)) {
          await expect(tid(page, `note-${other}`)).toBeHidden();
        }
        await expect(notes.getByText(SK['sim008.real'])).toBeVisible();
      }
    });

    // SIM-008.6.
    test('shows the source without the lens, until it is switched off', async ({ page }) => {
      await openSim(page);
      await place(page, 1.2);
      await expect(tid(page, 'label-sky-source')).toHaveText(SK['sim008.label.sky.source']);
      const shown = await tid(page, 'sky').evaluate((c) => c.toDataURL());
      await tid(page, 'undeflected').click();
      await expect(tid(page, 'label-sky-source')).toBeHidden();
      expect(await tid(page, 'sky').evaluate((c) => c.toDataURL())).not.toBe(shown);
    });

    test('keeps the title of the scale when the labels are off', async ({ page }) => {
      await openSim(page);
      await weigh(page, 2);
      await tid(page, 'labels-switch').click();
      await expect(tid(page, 'label-sky-lens')).toBeHidden();
      await expect(tid(page, 'label-side-lens')).toBeHidden();
      await expect(tid(page, 'label-sky-scale')).toBeVisible();
      await expect(tid(page, 'label-sky-scale')).toHaveText(/^[\d.]+″$/);
    });

    // SIM-008.10.
    test('explains the lens, with its sources and the real example', async ({ page }) => {
      await openSim(page);
      const explanation = page.locator('[data-region="explanation"]');
      for (const key of ['idea', 'ring', 'brightening', 'model']) {
        await expect(explanation).toContainText(SK[`sim008.explain.${key}`]);
      }
      await expect(explanation).toContainText(text('explain.sun', { sun: '1.75' }));
      expect(
        await explanation.locator('ul a').evaluateAll((all) => all.map((a) => a.href)),
      ).toEqual([
        'https://arxiv.org/abs/astro-ph/9606001',
        'https://arxiv.org/abs/1403.7377',
        'https://arxiv.org/abs/1002.0332',
        'https://arxiv.org/abs/1605.03938',
        'https://arxiv.org/abs/astro-ph/0612165',
        'https://arxiv.org/abs/1005.0398',
        'https://arxiv.org/abs/astro-ph/9905116',
      ]);
      const example = tid(page, 'link-refsdal');
      await expect(example).toHaveText(SK['sim008.refsdal.link']);
      await expect(example).toHaveAttribute('href', '../supernova-refsdal/');
      await example.click();
      await expect(page).toHaveURL(/supernova-refsdal\/$/);
      await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
    });
  });
}

/** The pairs of names of the observer view that lie on one another. */
function crossings(page) {
  return page.evaluate(() => {
    const names = [...document.querySelectorAll('[data-testid^="label-sky-"]')]
      .filter((label) => label.checkVisibility({ visibilityProperty: true }))
      .map((label) => [label.dataset.testid, label.getBoundingClientRect()]);
    return names.flatMap(([a, p], i) =>
      names
        .slice(i + 1)
        .filter(
          ([, q]) => p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom,
        )
        .map(([b]) => `${a} on ${b}`),
    );
  });
}

for (const vp of VIEWPORTS.filter((v) => v.width >= 1024)) {
  test.describe(`SIM-008 fit at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const reducedMotion of [false, true]) {
      test(`the module fits the window, reduced motion ${reducedMotion}`, async ({ page }) => {
        await openSim(page, { reducedMotion });
        for (const family of FONTS) {
          if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
          for (const preset of PRESETS) {
            await choose(page, preset);
            expect(await lowest(page), `${family ?? 'system font'} ${preset}`).toBeLessThanOrEqual(
              vp.height,
            );
          }
          // The pictures stay large enough to read.
          for (const name of ['view-side', 'view-sky']) {
            const box = await page.locator(`[data-region="${name}"] canvas`).boundingBox();
            expect(box.height, name).toBeGreaterThan(300);
            expect(box.width, name).toBeGreaterThan(260);
          }
        }
      });
    }
  });
}

test('the home page lists the simulation with the published ones and leads to it', async ({
  page,
}) => {
  const problems = watch(page);
  await page.goto('site/index.html');
  const published = page.getByRole('list', { name: SK['landing.group.published'], exact: true });
  const link = published.locator('a[href="simulations/gravitational-lens/"]');
  await expect(link).toHaveText(SK['landing.link.sim008'] ?? 'missing', { timeout: 2000 });
  await link.click();
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await expect(tid(page, 'preset-galaxy')).toBeVisible();
  expect(problems).toEqual([]);
});
