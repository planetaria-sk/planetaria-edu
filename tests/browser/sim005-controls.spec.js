import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import { HOUR, clock, openSim, scrubTo, select, snapshot, state, value } from './sim005-helpers.js';

const toggle = (page) => tid(page, 'play-toggle');
const waitFor = (page, progress) =>
  page.waitForFunction((p) => window.sim005.clock.time > p, progress, { timeout: 8000 });

for (const vp of VIEWPORTS) {
  test.describe(`SIM-005 controls at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('play, pause, resume and reset', async ({ page }) => {
      await openSim(page);
      await toggle(page).click();
      await waitFor(page, 0.05);
      await toggle(page).click();
      const paused = await clock(page);
      expect(paused.state).toBe('paused');
      await page.waitForTimeout(200);
      expect(await clock(page)).toEqual(paused);
      await expect(toggle(page)).toHaveText(SK['controls.resume']);
      await toggle(page).click();
      await waitFor(page, paused.time + 0.05);
      await tid(page, 'reset').click();
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped' });
    });

    // SIM-005.6 and .12: the slider moves the planet; its readout is the time in hours.
    test('the slider moves the planet across the star and reads the time in hours', async ({
      page,
    }) => {
      await openSim(page);
      const first = await state(page);
      await expect(tid(page, 'scrub-readout')).toHaveText(/^−\d+\.\d\u00a0h$/);
      await scrubTo(page, 1);
      expect((await state(page)).scene.discs[0].x).toBeGreaterThan(first.starRadius);
      await expect(tid(page, 'scrub-readout')).toHaveText(/^\d+\.\d\u00a0h$/);
      await expect(toggle(page)).toBeDisabled();
      await tid(page, 'scrub').press('Home');
      expect(await clock(page)).toMatchObject({ time: 0, finished: false });
      await expect(toggle(page)).toBeEnabled();
    });

    test('the planet can be dragged across the star', async ({ page }) => {
      await openSim(page);
      await toggle(page).click();
      // On a narrow window the button just pressed lies below the picture.
      await tid(page, 'stage').scrollIntoViewIfNeeded();
      const box = await tid(page, 'stage').boundingBox();
      const middle = [box.x + box.width / 2, box.y + box.height / 2];
      await page.mouse.move(middle[0] - 40, middle[1]);
      await page.mouse.down();
      await page.mouse.move(middle[0], middle[1], { steps: 5 });
      await page.mouse.up();
      const after = await state(page);
      expect(Math.abs(after.scene.discs[0].x)).toBeLessThan(0.03 * after.starRadius);
      expect((await clock(page)).state).toBe('paused');
      await page.mouse.move(middle[0] + 100, middle[1]);
      expect((await state(page)).progress).toBe(after.progress);
    });

    test('plays at the stated speed, which follows the group', async ({ page }) => {
      await openSim(page);
      for (const [id, hours] of [
        ['jupiter', '4'],
        ['earth-moon', '2'],
        ['gj-1214-b', '0.25'],
        ['model-ring', '2'],
      ]) {
        await select(page, id);
        await expect(page.locator('[data-region="timescale"]')).toContainText(
          SK['sim005.timescale'].replace('{hours}', hours),
        );
        const s = await state(page);
        expect((await clock(page)).rate).toBeCloseTo(
          (Number(hours) * HOUR) / (s.run.end - s.run.start),
          12,
        );
      }
    });

    // SIM-005.7
    test('the rings can be taken off where there are rings', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'rings-switch')).toBeDisabled();
      await expect(tid(page, 'rings-switch')).not.toBeChecked();
      for (const id of ['saturn', 'saturn-rings', 'model-ring']) {
        await select(page, id);
        await expect(tid(page, 'rings-switch')).toBeChecked();
        const deep = await value(page, 'maxDepth').innerText();
        await tid(page, 'rings-switch').uncheck();
        await expect(value(page, 'maxDepth')).not.toHaveText(deep);
        await tid(page, 'rings-switch').check();
        await expect(value(page, 'maxDepth')).toHaveText(deep);
      }
    });

    // SIM-005.4 and .7
    test('the enlarged view is for the Earth with the Moon, labelled, and changes no number', async ({
      page,
    }) => {
      await openSim(page);
      await expect(tid(page, 'zoom-switch')).toBeDisabled();
      await select(page, 'earth-moon');
      await scrubTo(page, 0.5);
      const common = await snapshot(page);
      const panel = await page.locator('[data-region="panel"]').innerText();
      const note = page.locator('[data-testid="axis-note"]');
      await expect(note).toHaveText(SK['sim005.curve.axis.common']);
      await tid(page, 'zoom-switch').check();
      await expect(note).toHaveText(SK['sim005.curve.axis.enlarged']);
      await expect(page.locator('.tick-depth')).toHaveCount(5);
      await expect(page.locator('.tick-depth').last()).toHaveText('0.0100\u00a0%');
      expect(await page.locator('[data-region="panel"]').innerText()).toBe(panel);
      await tid(page, 'zoom-switch').uncheck();
      expect((await snapshot(page)).pictures).toEqual(common.pictures);
      await expect(page.locator('.tick-depth')).toHaveCount(6);
    });

    test('one depth axis for every system (SIM-005.4)', async ({ page }) => {
      await openSim(page);
      const ticks = () => page.locator('.tick-depth').allInnerTexts();
      const first = await ticks();
      expect(first).toEqual([
        '0',
        '0.001\u00a0%',
        '0.01\u00a0%',
        '0.1\u00a0%',
        '1\u00a0%',
        '10\u00a0%',
      ]);
      for (const id of ['mars', 'hd-209458-b', 'model-ring', 'toi-1075-b']) {
        await select(page, id);
        expect(await ticks()).toEqual(first);
      }
    });

    test('reset restores everything', async ({ page }) => {
      await openSim(page);
      const first = await snapshot(page);
      await select(page, 'earth-moon');
      await tid(page, 'zoom-switch').check();
      await scrubTo(page, 0.7);
      await tid(page, 'labels-switch').click();
      await tid(page, 'reset').click();
      await page.evaluate(() => document.activeElement?.blur());
      expect(await snapshot(page)).toEqual(first);
    });

    test('works by keyboard in the order seen', async ({ page }) => {
      await openSim(page);
      await select(page, 'saturn');
      await tid(page, 'system').focus();
      const seen = [];
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press('Tab');
        seen.push(await page.evaluate(() => document.activeElement.dataset.testid));
      }
      expect(seen).toEqual(['reset', 'play-toggle', 'scrub', 'rings-switch', 'labels-switch']);
    });

    // SIM-005.11
    test('with reduced motion a button steps through the contacts to the end', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      await expect(tid(page, 'step')).toBeVisible();
      await expect(page.locator('[data-region="timescale"]')).toContainText(SK['sim005.stepped']);
      const seen = [0];
      for (let i = 0; i < 12 && (await tid(page, 'step').isEnabled()); i++) {
        await tid(page, 'step').click();
        seen.push((await clock(page)).time);
      }
      expect(seen.length).toBeGreaterThanOrEqual(6);
      expect(seen.at(-1)).toBe(1);
      await expect(tid(page, 'step')).toBeDisabled();
    });

    test('has no step button without reduced motion', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'step')).toBeHidden();
    });
  });
}
