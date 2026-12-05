import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, watch, tid } from './helpers.js';
import {
  FONTS,
  NBSP,
  NNBSP,
  PRESETS,
  SLOW,
  choose,
  fireAll,
  lowest,
  openSim,
  region,
  scrubShare,
  text,
} from './sim004-helpers.js';

/** Every state worth looking at: each speed alone and with all the others fired, at four times. */
const survey = (page) =>
  page.evaluate((presets) => {
    const { session, layout } = window.sim004;
    const stage = document.querySelector('[data-testid="stage"]');
    const failures = [];
    const offsets = {};
    let cases = 0;
    for (const all of [false, true]) {
      session.reset();
      for (const preset of presets) {
        if (!all) session.clearShots();
        session.choose(preset);
        for (const share of [0, 0.4, 0.8, 1]) {
          session.scrub(share * session.getState().duration);
          const frame = stage.getBoundingClientRect();
          const now = layout();
          cases += 1;
          const out = (x, y) =>
            x < -0.5 || y < -0.5 || x > frame.width + 0.5 || y > frame.height + 0.5;
          const points = [
            ...now.mountain,
            now.ball,
            ...now.shots.flatMap((shot) => shot.full),
            ...(now.closeUp ? now.closeUp.shots.flatMap((shot) => shot.full) : []),
          ];
          if (points.some((p) => out(p.x, p.y))) failures.push(`${preset} ${share}: a point`);
          for (const label of document.querySelectorAll('[data-testid^="label-"]')) {
            const name = label.dataset.testid.slice('label-'.length);
            const there = Object.hasOwn(now.anchors, name);
            if (label.hidden === there) failures.push(`${preset} ${share}: ${name} shown wrongly`);
            if (label.hidden) continue;
            const r = label.getBoundingClientRect();
            if (r.width === 0 || out(r.left - frame.left, r.top - frame.top)) {
              failures.push(`${preset} ${share} ${all}: ${name} leaves the stage`);
            }
            if (out(r.right - frame.left, r.bottom - frame.top)) {
              failures.push(`${preset} ${share} ${all}: ${name} leaves the stage`);
            }
            const at = [
              r.left - frame.left - now.anchors[name].x,
              r.top - frame.top - now.anchors[name].y,
            ];
            offsets[name] ??= at;
            if (Math.hypot(at[0] - offsets[name][0], at[1] - offsets[name][1]) > 0.1) {
              failures.push(`${preset} ${share} ${all}: ${name} left its place`);
            }
          }
        }
      }
    }
    return { cases, names: Object.keys(offsets).length, failures: failures.slice(0, 8) };
  }, PRESETS);

for (const vp of VIEWPORTS) {
  test.describe(`SIM-004 page at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('loads, fires a fall and an orbit with no console errors or failed requests', async ({
      page,
    }) => {
      const problems = watch(page);
      await openSim(page);
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.sim004.clock.finished, null, { timeout: 20000 });
      await choose(page, 'circular');
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.sim004.clock.finished, null, { timeout: 20000 });
      await expect(tid(page, 'play-toggle')).toBeDisabled();
      expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
      expect(problems).toEqual([]);
    });

    // SIM-004.2, .3 and .10: what the page states near the picture.
    test('states kind, scale and assumptions above the picture', async ({ page }) => {
      await openSim(page);
      await expect(page).toHaveTitle(SK['sim004.title']);
      await expect(page.locator('h1')).toHaveText(SK['sim004.title']);
      await expect(page.locator('[data-region="kind"]')).toHaveText(SK['sim004.kind']);
      await expect(page.locator('[data-region="scale"]')).toHaveText(
        text('scale', { altitude: '2', factor: '700' }),
      );
      await expect(page.locator('[data-region="assumptions"]')).toHaveText(
        text('assumptions', { radius: `6${NNBSP}371`, sound: '340.29' }),
      );
      let above = 0;
      for (const name of ['title', 'kind', 'scale', 'assumptions', 'stage']) {
        const box = await region(page, name);
        expect(box.y, name).toBeGreaterThanOrEqual(above - 0.5);
        above = box.y + box.height;
      }
    });

    // SIM-004.6 and .13.
    test('lays out the stage, the controls, the values and the explanation', async ({ page }) => {
      await openSim(page);
      const [stage, playback, presets, params, panel, explanation] = await Promise.all(
        ['stage', 'playback', 'presets', 'params', 'panel', 'explanation'].map((n) =>
          region(page, n),
        ),
      );
      expect(presets.y).toBeGreaterThanOrEqual(playback.y + playback.height);
      expect(params.y).toBeGreaterThanOrEqual(presets.y + presets.height);
      expect(panel.y).toBeGreaterThanOrEqual(params.y + params.height);
      if (vp.width >= 1024) {
        expect(playback.x).toBeGreaterThanOrEqual(stage.x + stage.width);
        expect(panel.x).toBeGreaterThanOrEqual(stage.x + stage.width);
        // The stage is tall: it takes the height of the module, down to the foot of the window.
        expect(stage.y + stage.height).toBeGreaterThan(vp.height - 20);
        expect(explanation.y).toBeGreaterThanOrEqual(stage.y + stage.height);
        expect(explanation.width).toBeGreaterThan(stage.width);
      } else {
        expect(playback.y).toBeGreaterThanOrEqual(stage.y + stage.height);
        expect(stage.height).toBeGreaterThan(stage.width);
        expect(explanation.y).toBeGreaterThanOrEqual(panel.y + panel.height);
      }
      const wider = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(wider).toBeLessThanOrEqual(0);
    });

    // SIM-004.6, .8, .11 and PL-4.7.
    test('keeps every path and label in the stage, each label at one offset', async ({ page }) => {
      await openSim(page);
      const report = await survey(page);
      expect(report).toEqual({ cases: 64, names: 18, failures: [] });
    });

    // SIM-004.7.
    test('offers the eight speeds in order, as buttons only', async ({ page }) => {
      await openSim(page);
      const buttons = page.locator('[data-testid^="preset-"]');
      expect(await buttons.evaluateAll((all) => all.map((b) => b.dataset.testid))).toEqual(
        PRESETS.map((preset) => `preset-${preset}`),
      );
      const shown = {
        car: ['preset.car', `120${NBSP}${SK['sim004.unit.kmPerHour']}`],
        plane: ['preset.plane', `900${NBSP}${SK['sim004.unit.kmPerHour']}`],
        mach3: ['preset.mach3', `3${NNBSP}675${NBSP}${SK['sim004.unit.kmPerHour']}`],
        mach10: ['preset.mach10', `12${NNBSP}250${NBSP}${SK['sim004.unit.kmPerHour']}`],
        circular: ['preset.circular', `7.91${NBSP}${SK['sim004.unit.kmPerSecond']}`],
        escape: ['preset.escape', `11.18${NBSP}${SK['sim004.unit.kmPerSecond']}`],
      };
      for (const [preset, [key, speed]] of Object.entries(shown)) {
        await expect(tid(page, `preset-${preset}`).locator('span')).toHaveText([text(key), speed]);
      }
      await expect(tid(page, 'preset-tenKm')).toHaveText(
        `10${NBSP}${SK['sim004.unit.kmPerSecond']}`,
      );
      await expect(tid(page, 'preset-thirteenKm')).toHaveText(
        `13${NBSP}${SK['sim004.unit.kmPerSecond']}`,
      );
      // The one range input of the page drags through time.
      await expect(page.locator('input[type="range"]')).toHaveCount(1);
      await expect(page.getByRole('group', { name: SK['sim004.presets'] })).toHaveCount(1);
      // Next to the escape speed: the Moon does not need it.
      const note = await tid(page, 'moon-note').boundingBox();
      const escape = await tid(page, 'preset-escape').boundingBox();
      await expect(tid(page, 'moon-note')).toHaveText(SK['sim004.moon']);
      // Eight speeds in two rows of four leave no cell beside it: the note is right under it.
      const gap = note.y - (escape.y + escape.height);
      expect(gap).toBeGreaterThanOrEqual(0);
      expect(gap).toBeLessThanOrEqual(8);
      expect(note.x).toBeLessThanOrEqual(escape.x);
      expect(note.x + note.width).toBeGreaterThanOrEqual(escape.x + escape.width);
    });

    // SIM-004.8.
    test('shows a labelled close-up for the slow speeds, with its scale', async ({ page }) => {
      await openSim(page);
      for (const preset of SLOW) {
        await choose(page, preset);
        await scrubShare(page, 1);
        await expect(tid(page, 'label-closeup')).toHaveText(SK['sim004.label.closeup']);
        await expect(tid(page, 'label-scale')).toHaveText(/^(5|10)\u00a0km$/);
        await expect(tid(page, 'label-height')).toHaveText(text('label.height', { altitude: '2' }));
        // Beside the close-up: by what factor its heights are stretched, as it is drawn.
        const factor = await page.evaluate(() => window.sim004.layout().closeUp.stretch);
        expect(factor).toBeGreaterThanOrEqual(2);
        await expect(tid(page, 'label-stretch')).toHaveText(
          text('label.stretch', { factor: String(factor) }),
        );
        await expect(tid(page, `label-shot-${preset}`)).toBeVisible();
      }
      await tid(page, 'clear').click();
      await choose(page, 'tenKm');
      await expect(tid(page, 'label-closeup')).toBeHidden();
      await expect(tid(page, 'label-scale')).toBeHidden();
      await expect(tid(page, 'label-height')).toBeHidden();
      await expect(tid(page, 'label-stretch')).toBeHidden();
      // The switch of the labels leaves the scales of the close-up.
      await choose(page, 'car');
      await tid(page, 'labels-switch').click();
      await expect(tid(page, 'label-earth')).toBeHidden();
      await expect(tid(page, 'label-scale')).toBeVisible();
      await expect(tid(page, 'label-closeup')).toBeVisible();
      await expect(tid(page, 'label-height')).toBeVisible();
      await expect(tid(page, 'label-stretch')).toBeVisible();
    });

    // Chore c8: a flat Earth beside the real one, both distances computed by the model.
    test('marks where Mach 10 would land on a flat Earth, and says why not', async ({ page }) => {
      await openSim(page);
      await choose(page, 'mach10');
      await expect(tid(page, 'label-flat')).toBeHidden();
      await expect(tid(page, 'flat-note')).toBeVisible();
      await expect(tid(page, 'flat-note')).toHaveText(
        text('note.flat', { round: '22.4', flat: '20.2' }),
      );
      await expect(tid(page, 'car-note')).toBeHidden();
      await scrubShare(page, 1);
      await expect(tid(page, 'label-flat')).toHaveText(
        text('label.flat', { round: '76.1', flat: '68.7' }),
        { useInnerText: true },
      );
      await choose(page, 'tenKm');
      await expect(tid(page, 'flat-note')).toBeHidden();
    });

    test('says of the car that a dropped ball falls as long', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'car-note')).toBeVisible();
      await expect(tid(page, 'car-note')).toHaveText(
        text('note.car', { altitude: '2', time: '20.2' }),
      );
      await expect(tid(page, 'flat-note')).toBeHidden();
      await choose(page, 'plane');
      await expect(tid(page, 'car-note')).toBeHidden();
    });

    // The longest speed, chosen and so in bold, in the font of this machine and in a wider one.
    test('keeps every speed inside its button', async ({ page }) => {
      await openSim(page);
      for (const family of FONTS) {
        if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
        for (const preset of PRESETS) {
          await choose(page, preset);
          const broken = await page.evaluate(() =>
            [...document.querySelectorAll('button.preset span')]
              .filter((span) => {
                const text = span.getBoundingClientRect();
                const button = span.parentElement.getBoundingClientRect();
                // Inside the border of 2 px, on one line.
                const lines = text.height / parseFloat(getComputedStyle(span).lineHeight);
                return text.left < button.left + 2 || text.right > button.right - 2 || lines > 1.5;
              })
              .map((span) => span.textContent),
          );
          expect(broken, `${family ?? 'system font'} ${preset}`).toEqual([]);
        }
      }
    });

    test('lays no label on another, ready and with every shot fired', async ({ page }) => {
      await openSim(page);
      const clashes = () =>
        page.evaluate(() => {
          const shown = [...document.querySelectorAll('[data-testid^="label-"]')]
            .filter((e) => e.checkVisibility() && e.dataset.testid !== 'labels-switch')
            .map((e) => ({ name: e.dataset.testid, r: e.getBoundingClientRect() }));
          const found = [];
          shown.forEach((a, i) => {
            for (const b of shown.slice(i + 1)) {
              const across = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
              const down = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
              if (across > 0.5 && down > 0.5) found.push(`${a.name} ${b.name}`);
            }
          });
          return found;
        });
      for (const family of FONTS) {
        if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
        await tid(page, 'reset').click();
        expect(await clashes(), `${family ?? 'system font'} ready`).toEqual([]);
        for (const last of ['car', 'mach10', 'thirteenKm']) {
          await fireAll(page, last);
          expect(await clashes(), `${family ?? 'system font'} all, ${last}`).toEqual([]);
        }
      }
    });

    // PL-4.6: each slow speed has a leader up to its impact, which hides with it.
    test('leads each slow speed to its impact, and hides the leader with it', async ({ page }) => {
      await openSim(page);
      await fireAll(page);
      const leaders = () =>
        page.evaluate((presets) => {
          return presets.map((preset) => {
            const label = document.querySelector(`[data-testid="label-shot-${preset}"]`);
            const { height, content } = getComputedStyle(label, '::before');
            return { height, content, visibility: getComputedStyle(label, '::before').visibility };
          });
        }, SLOW);
      const shown = await leaders();
      expect(shown.map((l) => l.height)).toEqual(['4px', '20px', '36px', '52px']);
      expect(shown.every((l) => l.content === '""' && l.visibility === 'visible')).toBe(true);
      await tid(page, 'labels-switch').click();
      expect((await leaders()).every((l) => l.visibility === 'hidden')).toBe(true);
    });

    // SIM-004.6: an escape path goes on beyond the view, and the page says so.
    test('says of the escape path that it continues', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'escape-note')).toBeHidden();
      await choose(page, 'escape');
      await expect(tid(page, 'escape-note')).toBeVisible();
      await expect(tid(page, 'escape-note')).toHaveText(SK['sim004.escape']);
      await expect(tid(page, 'label-continues-escape')).toBeHidden();
      await scrubShare(page, 1);
      await expect(tid(page, 'label-continues-escape')).toHaveText(SK['sim004.label.continues']);
      await choose(page, 'tenKm');
      await expect(tid(page, 'escape-note')).toBeHidden();
      await expect(tid(page, 'label-continues-escape')).toBeVisible();
      // SIM-004.5: the hyperbola goes on in the same way, with its own note.
      await choose(page, 'thirteenKm');
      await expect(tid(page, 'escape-note')).toBeVisible();
      await expect(tid(page, 'label-continues-thirteenKm')).toBeHidden();
      await scrubShare(page, 1);
      for (const preset of ['escape', 'thirteenKm']) {
        await expect(tid(page, `label-continues-${preset}`)).toHaveText(
          SK['sim004.label.continues'],
        );
      }
    });

    // SIM-004.11.
    test('keeps the shots fired, each with its speed', async ({ page }) => {
      await openSim(page);
      await fireAll(page);
      for (const preset of PRESETS) await expect(tid(page, `label-shot-${preset}`)).toBeVisible();
      await expect(tid(page, 'label-shot-circular')).toHaveText(
        `7.91${NBSP}${SK['sim004.unit.kmPerSecond']}`,
      );
      await expect(tid(page, 'label-shot-car')).toHaveText(
        `120${NBSP}${SK['sim004.unit.kmPerHour']}`,
      );
      await expect(tid(page, 'label-shot-mach10')).toHaveText(
        `12${NNBSP}250${NBSP}${SK['sim004.unit.kmPerHour']}`,
      );
      await tid(page, 'clear').click();
      for (const preset of PRESETS) await expect(tid(page, `label-shot-${preset}`)).toBeHidden();
    });

    test('shows the explanation with its sources', async ({ page }) => {
      await openSim(page);
      const explanation = page.locator('[data-region="explanation"]');
      for (const key of ['idea', 'speeds', 'model', 'drawing']) {
        await expect(explanation).toContainText(SK[`sim004.explain.${key}`]);
      }
      const links = explanation.locator('a');
      expect(await links.evaluateAll((all) => all.map((a) => a.href))).toEqual([
        'https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html',
        'https://ssd.jpl.nasa.gov/astro_par.html',
        'https://ntrs.nasa.gov/citations/19770009539',
      ]);
    });
  });
}

for (const vp of VIEWPORTS.filter((v) => v.width >= 1024)) {
  test.describe(`SIM-004 fit at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const reducedMotion of [false, true]) {
      test(`the module fits the window, reduced motion ${reducedMotion}`, async ({ page }) => {
        await openSim(page, { reducedMotion });
        for (const family of FONTS) {
          if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
          for (const preset of ['car', 'mach10', 'tenKm', 'escape', 'thirteenKm']) {
            await choose(page, preset);
            await scrubShare(page, 1);
            expect(await lowest(page), `${family ?? 'system font'} ${preset}`).toBeLessThanOrEqual(
              vp.height,
            );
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
  const link = published.locator('a[href="simulations/newton-cannon/"]');
  await expect(link).toHaveText(SK['landing.link.sim004'] ?? 'missing', { timeout: 2000 });
  await link.click();
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await expect(tid(page, 'preset-car')).toBeVisible();
  expect(problems).toEqual([]);
});
