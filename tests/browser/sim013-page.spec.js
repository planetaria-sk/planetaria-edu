import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, watch, tid } from './helpers.js';
import {
  FONTS,
  INSTRUMENTS,
  NNBSP,
  NBSP,
  SKY_LABELS,
  STARS,
  TOP_LABELS,
  choose,
  crossings,
  lowest,
  measureWith,
  openSim,
  region,
  run,
  text,
  useFont,
} from './sim013-helpers.js';

/** Every state worth looking at: each star, distances across the range, through the year. */
const survey = (page) =>
  page.evaluate((stars) => {
    const { session, layout } = window.sim013;
    const failures = [];
    const offsets = {};
    let cases = 0;
    session.setMarks(true);
    for (const second of [false, true]) {
      session.setSecond(second);
      for (const star of [...stars, 'near', 'far']) {
        if (star === 'near') session.setDistance(1);
        else if (star === 'far') session.setDistance(1e9);
        else session.choose(star);
        session.setSecondDistance(star === 'far' ? 1 : 30);
        for (const time of [0, 1.5, 3, 5, 6, 8, 9, 10.5, 12]) {
          session.setTime(time);
          const now = layout();
          cases += 1;
          for (const [view, canvas] of [
            ['top', 'stage'],
            ['sky', 'sky'],
          ]) {
            const frame = document
              .querySelector(`[data-testid="${canvas}"]`)
              .getBoundingClientRect();
            const out = (x, y) =>
              x < -0.5 || y < -0.5 || x > frame.width + 0.5 || y > frame.height + 0.5;
            const points =
              view === 'top'
                ? [now.top.earth, now.top.star, now.top.sight]
                : now.sky.stars.flatMap((s) => s.path);
            const here = `${star} ${second} ${time} ${view}`;
            for (const note of document.querySelectorAll(
              `.stage-note[data-testid^="label-${view}-"]`,
            )) {
              const r = note.getBoundingClientRect();
              if (
                out(r.left - frame.left, r.top - frame.top) ||
                out(r.right - frame.left, r.bottom - frame.top)
              ) {
                failures.push(`${here}: a note leaves its view`);
              }
            }
            if (points.some((p) => out(p.x, p.y))) failures.push(`${here}: a point`);
            for (const label of document.querySelectorAll(
              `.body-label[data-testid^="label-${view}-"]`,
            )) {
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
              if (Math.hypot(at[0] - first[0], at[1] - first[1]) > 0.6) {
                failures.push(`${here}: ${name} left its place`);
              }
            }
          }
        }
      }
    }
    return { cases, names: Object.keys(offsets).length, failures: failures.slice(0, 8) };
  }, STARS);

for (const vp of VIEWPORTS) {
  test.describe(`SIM-013 page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('loads and runs through the year with no console errors', async ({ page }) => {
      const problems = watch(page);
      await openSim(page);
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.sim013.clock.finished, null, { timeout: 25000 });
      await expect(tid(page, 'play-toggle')).toBeDisabled();
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
      expect(problems).toEqual([]);
    });

    // SIM-013.8 and PL-5: what the page states near the picture.
    test('states kind, scale with its comparison and assumptions above the views', async ({
      page,
    }) => {
      await openSim(page);
      await expect(page).toHaveTitle(SK['sim013.title']);
      await expect(page.locator('h1')).toHaveText(SK['sim013.title']);
      await expect(page.locator('[data-region="kind"]')).toHaveText(SK['sim013.kind']);
      await expect(page.locator('[data-region="assumptions"]')).toHaveText(
        SK['sim013.assumptions'],
      );
      const scale = page.locator('[data-region="scale"] span');
      await expect(scale).toHaveText(text('scale', { distance: `2.7${NBSP}km` }));
      await run(page, 'setDistance', 10000);
      await expect(scale).toHaveText(text('scale', { distance: `21${NNBSP}000${NBSP}km` }));
      await page.evaluate(() => window.scrollTo(0, 0));
      let above = 0;
      for (const name of ['title', 'kind', 'scale', 'assumptions', 'view-top']) {
        const box = await region(page, name);
        expect(box.y, name).toBeGreaterThanOrEqual(above - 0.5);
        above = box.y + box.height;
      }
    });

    // SIM-013.1 and the layout the owner decided.
    test('lays out the two views, the controls in their order and the explanation', async ({
      page,
    }) => {
      await openSim(page);
      const names = [
        'view-top',
        'view-sky',
        'notes',
        'playback',
        'distance',
        'stars',
        'instruments',
        'panel',
        'explanation',
      ];
      const [top, sky, notes, playback, distance, stars, instruments, panel, explanation] =
        await Promise.all(names.map((n) => region(page, n)));
      const column = [playback, distance, stars, instruments, panel];
      for (let i = 1; i < column.length; i += 1) {
        expect(column[i].y).toBeGreaterThanOrEqual(column[i - 1].y + column[i - 1].height);
      }
      expect(notes.y).toBeGreaterThanOrEqual(top.y + top.height);
      if (vp.width >= 1024) {
        expect(sky.x).toBeGreaterThanOrEqual(top.x + top.width);
        expect(sky.y).toBe(top.y);
        expect(playback.x).toBeGreaterThanOrEqual(sky.x + sky.width);
        expect(explanation.y).toBeGreaterThanOrEqual(panel.y + panel.height);
        expect(explanation.width).toBeGreaterThan(top.width + sky.width);
      } else {
        expect(sky.y).toBeGreaterThanOrEqual(top.y + top.height);
        expect(playback.y).toBeGreaterThanOrEqual(notes.y + notes.height);
        expect(explanation.y).toBeGreaterThanOrEqual(panel.y + panel.height);
      }
      const wider = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(wider).toBeLessThanOrEqual(0);
    });

    // PL-4.7 and the standard check that everything stays in frame.
    test('keeps both views and every label inside, each label at one offset', async ({ page }) => {
      await openSim(page);
      const report = await survey(page);
      expect(report).toEqual({
        cases: 126,
        names: TOP_LABELS.length + SKY_LABELS.length,
        failures: [],
      });
    });

    // PL-4.7: in the ready state and in each preset no two labels lie on each other.
    test('lays no label on another when ready and in every preset', async ({ page }) => {
      for (const family of FONTS) {
        await openSim(page);
        await useFont(page, family);
        expect(await crossings(page), `${family} ready`).toEqual([]);
        for (const all of [false, true]) {
          await run(page, 'setAllLimits', all);
          for (const instrument of INSTRUMENTS) {
            await measureWith(page, instrument);
            for (const star of STARS) {
              await choose(page, star);
              expect(await crossings(page), `${family} ${instrument} ${star} ${all}`).toEqual([]);
            }
          }
        }
        await run(page, 'setMarks', true);
        await run(page, 'setSecond', true);
        for (const star of STARS) {
          await choose(page, star);
          expect(await crossings(page), `${family} marks and second ${star}`).toEqual([]);
        }
      }
    });

    // SIM-013.5: each preset states its published parallax and the source.
    test('names the published parallax of each preset star', async ({ page }) => {
      await openSim(page);
      const expected = {
        proxima: ['768.07', '0.05'],
        cyg61: ['285.99', '0.06'],
        vega: ['128.9', '0.6'],
        delCep: ['3.56', '0.15'],
        rsPup: ['0.569', '0.017'],
      };
      for (const star of STARS) {
        await choose(page, star);
        const [p, e] = expected[star];
        await expect(tid(page, 'star-note')).toHaveText(text(`note.${star}`, { p, e }));
        await expect(tid(page, 'star-source')).toHaveAttribute(
          'href',
          /^https:\/\/vizier\.cfa\.harvard\.edu\//,
        );
      }
      await run(page, 'setDistance', 50);
      await expect(tid(page, 'star-note')).toHaveText(SK['sim013.note.own']);
      await expect(tid(page, 'star-source')).toBeHidden();
    });

    // SIM-013.11 and .12.
    test('explains with sources, and links to the pages before and after', async ({ page }) => {
      await openSim(page);
      const explanation = page.locator('[data-region="explanation"]');
      for (const key of ['idea', 'geometry', 'history']) {
        await expect(explanation).toContainText(SK[`sim013.explain.${key}`]);
      }
      await expect(explanation).toContainText(text('explain.parsec', { ly: '3.26' }));
      await expect(explanation).toContainText(
        text('explain.reach', {
          ground: `88${NBSP}pc`,
          hipparcos: `100${NBSP}pc`,
          hubble: `2${NNBSP}200${NBSP}pc`,
          gaia: `3${NNBSP}300${NBSP}pc`,
        }),
      );
      await expect(explanation).toContainText(SK['sim013.explain.limit']);
      expect(
        await explanation.locator('ul a').evaluateAll((all) => all.map((a) => a.href)),
      ).toEqual([
        'https://arxiv.org/abs/2009.11913',
        'https://arxiv.org/abs/1510.06262',
        'https://arxiv.org/abs/1706.00709',
        'https://adsabs.harvard.edu/pdf/1997A%26A...323L..49P',
        'https://arxiv.org/abs/1801.01120',
        'https://arxiv.org/abs/2012.03380',
        'https://arxiv.org/abs/1312.2871',
        'https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=I/355/gaiadr3',
        'https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=I/239/hip_main',
        'https://ssd.jpl.nasa.gov/astro_par.html',
        'https://ssd.jpl.nasa.gov/planets/approx_pos.html',
      ]);
      await expect(tid(page, 'link-angles')).toHaveText(SK['sim013.angles.link']);
      await expect(tid(page, 'link-angles')).toHaveAttribute('href', '../angles-on-the-sky/');
      await tid(page, 'link-angles').click();
      await expect(page).toHaveURL(/angles-on-the-sky\/$/);
      await expect(page.locator('h1')).toHaveText(SK['reserved.angles-on-the-sky.title'] ?? '?');
      await page.goBack();
      await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
      const next = tid(page, 'link-cepheids');
      await expect(next).toHaveText(SK['sim013.cepheids.link']);
      await expect(next).toHaveAttribute('href', '../cepheids-and-distance/');
      await next.click();
      await expect(page).toHaveURL(/cepheids-and-distance\/$/);
      await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
    });
  });
}

// The uncertainty discs at their largest: far stars measured from the ground, also on a large
// window, as a projector shows it.
for (const [width, height] of [
  [1920, 1080],
  [1440, 900],
  [1024, 768],
  [390, 844],
]) {
  test.describe(`SIM-013 large uncertainty at ${width}x${height}`, () => {
    test.use({ viewport: { width, height } });

    test('the discs leave the scale bar free; names and magnification read on them', async ({
      page,
    }) => {
      await openSim(page);
      const look = () =>
        page.evaluate(() => {
          const { sky } = window.sim013.layout();
          const canvas = document.querySelector('[data-testid="sky"]').getBoundingClientRect();
          const touched = ['label-sky-scale'].filter((id) => {
            const r = document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect();
            return sky.stars.some(({ star }) => {
              const x = star.x + canvas.left;
              const y = star.y + canvas.top;
              return (
                Math.hypot(
                  x - Math.min(Math.max(x, r.left), r.right),
                  y - Math.min(Math.max(y, r.top), r.bottom),
                ) <= sky.sigma
              );
            });
          });
          return {
            sigma: sky.sigma,
            hidden: sky.sigmaHidden,
            touched,
            backed: ['label-sky-star', 'label-sky-second', 'label-sky-magnification'].map(
              (id) =>
                getComputedStyle(document.querySelector(`[data-testid="${id}"]`)).backgroundColor,
            ),
          };
        });
      const plain = 'rgba(0, 0, 0, 0)';
      // Proxima from the ground: no disc, and the names without a ground of their own.
      expect((await look()).backed).toEqual([plain, plain, plain]);
      await run(page, 'setDistance', 10000);
      for (const second of [false, true]) {
        await run(page, 'setSecondDistance', 10000);
        await run(page, 'setSecond', second);
        const seen = await look();
        expect(seen.hidden).toBe(false);
        expect(seen.sigma).toBeGreaterThan(40);
        expect(seen.touched).toEqual([]);
        expect(seen.backed).not.toContain(plain);
      }
    });
  });
}

for (const vp of VIEWPORTS.filter((v) => v.width >= 1024)) {
  test.describe(`SIM-013 fit at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const reducedMotion of [false, true]) {
      test(`the module fits the window, reduced motion ${reducedMotion}`, async ({ page }) => {
        for (const family of FONTS) {
          await openSim(page, { reducedMotion });
          await useFont(page, family);
          for (const star of STARS) {
            await choose(page, star);
            expect(await lowest(page), `${family ?? 'system font'} ${star}`).toBeLessThanOrEqual(
              vp.height,
            );
          }
          await run(page, 'setSecond', true);
          await run(page, 'setMarks', true);
          expect(await lowest(page), 'all shown').toBeLessThanOrEqual(vp.height);
          // The pictures stay large enough to read.
          for (const name of ['view-top', 'view-sky']) {
            const box = await page.locator(`[data-region="${name}"] canvas`).boundingBox();
            expect(box.height, name).toBeGreaterThan(270);
            expect(box.width, name).toBeGreaterThan(260);
          }
          // A row of buttons and what lies under it are a normal gap apart.
          const gaps = await page.evaluate(() => {
            const box = (s) => document.querySelector(s).getBoundingClientRect();
            return [
              box('[data-testid="scrub"]').top - box('[data-testid="play-toggle"]').bottom,
              box('.star-source-line').top - box('.star-grid').bottom,
              box('#limit-short').top - box('.instrument-grid').bottom,
              box('[data-region="params"]').top - box('[data-region="instruments"]').bottom,
              box('[data-region="instruments"]').top - box('[data-region="stars"]').bottom,
            ];
          });
          for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(7.9);
        }
      });
    }
  });
}

test('the module is the same height with the labels off', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await openSim(page);
  const before = await lowest(page);
  await tid(page, 'labels-switch').click();
  expect(await lowest(page)).toBe(before);
});
