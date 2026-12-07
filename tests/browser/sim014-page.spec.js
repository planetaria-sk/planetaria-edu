import { test, expect } from '@playwright/test';
import { VIEWPORTS, SUBPATH_BASE, watch, tid } from './helpers.js';
import { MODULE, STEPS, choose, openSim, region, state, text, value } from './sim014-helpers.js';

for (const vp of VIEWPORTS) {
  test.describe(`SIM-014 part 1 at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const [name, base] of [
      ['root', '/'],
      ['subpath', SUBPATH_BASE],
    ]) {
      test(`${name}: opens without errors and draws the dome with its labels`, async ({ page }) => {
        const problems = watch(page);
        await openSim(page, { base });
        await expect(page.locator('h1')).toHaveText(text('title'));
        expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
        const box = await tid(page, 'stage').boundingBox();
        expect(box.width).toBeGreaterThan(200);
        for (const id of ['north', 'east', 'south', 'west', 'observer', 'zenith']) {
          await expect(tid(page, `label-${id}`)).not.toBeHidden();
        }
        expect(problems).toEqual([]);
      });
    }

    test('no text of the page has a doubled degree sign, in any part or step', async ({ page }) => {
      await openSim(page);
      const doubled = [];
      const read = async (where) => {
        const body = await page.evaluate(() => document.body.innerText);
        if (body.includes('°°')) doubled.push(where);
      };
      for (const step of STEPS) {
        await choose(page, step);
        await read(`day ${step}`);
      }
      await tid(page, 'part-night').click();
      await read('night');
      for (const id of ['bowl', 'mizar', 'pleiades', 'lyrae']) {
        await tid(page, `region-${id}`).click();
        await read(`region ${id}`);
      }
      await tid(page, 'part-sizes').click();
      await read('sizes');
      expect(doubled).toEqual([]);
    });

    test('the four steps show their own text, angle and marks', async ({ page }) => {
      await openSim(page);
      const degrees = { circle: '360.00°', half: '180.00°', quarter: '90.00°', phases: '90.00°' };
      for (const step of STEPS) {
        await choose(page, step);
        await expect(tid(page, `step-${step}`)).toHaveAttribute('aria-pressed', 'true');
        await expect(tid(page, 'story-title')).toHaveText(text(`step.${step}.title`));
        await expect(value(page, 'deg')).toHaveText(degrees[step]);
      }
      await expect(tid(page, 'composed')).toBeVisible();
      await choose(page, 'circle');
      await expect(tid(page, 'composed')).toBeHidden();
    });

    test('next and back walk the steps, and stop at the ends', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'back')).toBeDisabled();
      for (const step of STEPS.slice(1)) {
        await tid(page, 'next').click();
        expect((await state(page)).step).toBe(step);
      }
      await expect(tid(page, 'next')).toBeDisabled();
      await tid(page, 'back').click();
      expect((await state(page)).step).toBe('quarter');
    });

    test('the table gives the four units, in the number format of the platform', async ({
      page,
    }) => {
      await openSim(page);
      await choose(page, 'quarter');
      await expect(value(page, 'arcmin')).toHaveText('5\u00a0400′');
      await expect(value(page, 'arcsec')).toHaveText('324\u00a0000″');
      await expect(value(page, 'mas')).toHaveText('324\u00a0000\u00a0000 mas');
    });

    test('step 2 marks two angles, and the choice between them changes the table', async ({
      page,
    }) => {
      await openSim(page);
      await choose(page, 'half');
      await expect(value(page, 'deg')).toHaveText('180.00°');
      await tid(page, 'angle-1').click();
      await expect(value(page, 'deg')).toHaveText('90.00°');
    });

    test('the two grids take turns and both can be off', async ({ page }) => {
      await openSim(page);
      const horizon = tid(page, 'grid-horizon');
      const radec = tid(page, 'grid-radec');
      await expect(horizon).toBeChecked();
      await expect(tid(page, 'label-alt-45')).not.toBeHidden();
      await radec.check();
      await expect(horizon).not.toBeChecked();
      await expect(tid(page, 'label-alt-45')).toBeHidden();
      await expect(tid(page, 'label-ra-0')).toBeAttached();
      await radec.uncheck();
      await expect(horizon).not.toBeChecked();
      expect(await page.evaluate(() => window.sim014.view.grid)).toBe('off');
    });

    test('the row of phases: five Moons, each with angle, name and age, and a click shows it', async ({
      page,
    }) => {
      await openSim(page);
      const phases = await page.evaluate(() => window.sim014.state().row);
      expect(phases.map((p) => p.age)).toEqual([0, 4, 7, 11, 15]);
      for (let i = 0; i < 5; i++) await expect(tid(page, `phase-${i}`)).toBeVisible();
      await tid(page, 'phase-4').click();
      const now = await state(page);
      expect(now.step).toBe('phases');
      expect(now.phase).toBe(4);
      await expect(tid(page, 'phase-4')).toHaveAttribute('aria-pressed', 'true');
    });

    test('every Moon is turned so that its lit side points at the Sun on the picture', async ({
      page,
    }) => {
      await openSim(page);
      await choose(page, 'phases');
      const moons = await page.evaluate(() =>
        window.sim014
          .layout()
          .bodies.filter((b) => b.kind === 'moon')
          .map(({ x, y, lit }) => ({ x, y, lit })),
      );
      const sun = await page.evaluate(() => {
        const b = window.sim014.layout().bodies.find((body) => body.kind === 'sun');
        return { x: b.x, y: b.y };
      });
      expect(moons).toHaveLength(4);
      for (const moon of moons) {
        const toSun = Math.atan2(sun.y - moon.y, sun.x - moon.x);
        const turn = Math.atan2(Math.sin(moon.lit - toSun), Math.cos(moon.lit - toSun));
        expect(Math.abs(turn)).toBeLessThan(1e-6);
      }
    });

    test('changing the step does not move the regions of the page', async ({ page }) => {
      test.skip(vp.width < 1024, 'narrow windows stack the regions');
      await openSim(page);
      const places = {};
      for (const step of STEPS) {
        await choose(page, step);
        for (const name of MODULE) {
          const box = await region(page, name);
          const key = `${name}`;
          places[key] ??= box;
          expect(box, `${step} ${name}`).toEqual(places[key]);
        }
      }
    });

    test('the grid has a default for each step, until the learner touches its switch', async ({
      page,
    }) => {
      await openSim(page);
      const horizon = tid(page, 'grid-horizon');
      for (const [step, on] of [
        ['circle', true],
        ['half', true],
        ['quarter', false],
        ['phases', false],
      ]) {
        await choose(page, step);
        if (on) await expect(horizon).toBeChecked();
        else await expect(horizon).not.toBeChecked();
      }
      // Touching the switch makes the choice hold in every step, until the reset.
      await horizon.check();
      await choose(page, 'circle');
      await expect(horizon).toBeChecked();
      await choose(page, 'quarter');
      await expect(horizon).toBeChecked();
      await tid(page, 'grid-radec').check();
      await choose(page, 'half');
      await expect(tid(page, 'grid-radec')).toBeChecked();
      await tid(page, 'reset').click();
      await expect(horizon).toBeChecked();
      await choose(page, 'phases');
      await expect(horizon).not.toBeChecked();
    });
  });
}

// The cause of the flaky frame test of stage two: the note under the picture was rebuilt at every
// paint, so the browser rasterised the bottom of the card, with its rounded corner, again over the
// old pixels, and the antialiased corner pixels came out one level apart from run to run.
test('the note under the picture is not rebuilt when it says the same', async ({ page }) => {
  await openSim(page);
  await page.evaluate(() => window.sim014.renderFrame({ step: 'phases' }));
  const changes = await page.evaluate(() => {
    const seen = [];
    const watcher = new MutationObserver((records) => seen.push(...records));
    watcher.observe(document.getElementById('under'), {
      childList: true,
      subtree: true,
      characterData: true,
    });
    window.sim014.renderFrame({ step: 'phases' });
    return new Promise((done) =>
      setTimeout(() => {
        seen.push(...watcher.takeRecords());
        done(seen.length);
      }, 50),
    );
  });
  expect(changes).toBe(0);
});
