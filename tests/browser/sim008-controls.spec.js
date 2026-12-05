import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, setRange, tid } from './helpers.js';
import {
  FONTS,
  NBSP,
  PRESETS,
  choose,
  clock,
  openSim,
  pictures,
  state,
  value,
  text,
} from './sim008-helpers.js';

const toggle = (page) => tid(page, 'play-toggle');
const waitForTime = (page, time) =>
  page.waitForFunction((t) => window.sim008.clock.time >= t, time, { timeout: 20000 });
const snapshot = async (page) => ({
  page: await page.evaluate(() => ({
    text: document.body.innerText,
    inputs: [...document.querySelectorAll('input')].map((e) => [e.value, e.checked]),
    pressed: [...document.querySelectorAll('[aria-pressed]')].map((e) =>
      e.getAttribute('aria-pressed'),
    ),
  })),
  pictures: await pictures(page),
});

for (const vp of VIEWPORTS) {
  test.describe(`SIM-008 controls at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('start stopped with the galaxy, two images, and nothing moves', async ({ page }) => {
      await openSim(page);
      expect(await clock(page)).toMatchObject({ time: 5, state: 'stopped', end: 20 });
      expect(await state(page)).toMatchObject({
        preset: 'galaxy',
        offset: -1,
        massFactor: 1,
        undeflected: true,
        ring: false,
      });
      await expect(tid(page, 'preset-galaxy')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('[aria-pressed="true"]')).toHaveCount(1);
      await expect(tid(page, 'scrub-readout')).toHaveText('−2.16″');
      await expect(tid(page, 'step')).toBeHidden();
      await expect(page.locator('[data-region="timescale"]')).toHaveText(
        text('timescale', { seconds: '20' }),
      );
      await page.waitForTimeout(300);
      expect((await clock(page)).time).toBe(5);
    });

    // SIM-008.11.
    test('sweeps the source through the ring: play, pause, resume and reset', async ({ page }) => {
      await openSim(page);
      await toggle(page).click();
      await waitForTime(page, 6);
      await toggle(page).click();
      const paused = await clock(page);
      expect(paused.state).toBe('paused');
      await page.waitForTimeout(200);
      expect(await clock(page)).toEqual(paused);
      await expect(toggle(page)).toHaveText(SK['controls.resume']);
      await toggle(page).click();
      await waitForTime(page, 10);
      expect((await state(page)).ring).toBe(true);
      await tid(page, 'reset').click();
      expect(await clock(page)).toMatchObject({ time: 5, state: 'stopped' });
    });

    // SIM-008.3: the source by slider.
    test('the slider places the source, from one side to the other', async ({ page }) => {
      await openSim(page);
      await tid(page, 'scrub').press('Home');
      expect((await state(page)).offset).toBe(-2);
      await expect(tid(page, 'scrub-readout')).toHaveText('−4.32″');
      await tid(page, 'scrub').press('End');
      expect((await state(page)).offset).toBe(2);
      await expect(toggle(page)).toBeDisabled();
      await tid(page, 'scrub').press('ArrowLeft');
      await expect(toggle(page)).toBeEnabled();
      await setRange(tid(page, 'scrub'), 10);
      expect(await state(page)).toMatchObject({ offset: 0, ring: true });
      await expect(value(page, 'offset')).toHaveText('0.00');
      // A hand on the slider stops a running sweep.
      await tid(page, 'scrub').press('Home');
      await toggle(page).click();
      await setRange(tid(page, 'scrub'), 12);
      expect((await clock(page)).state).not.toBe('running');
    });

    // SIM-008.3: and by dragging, in the observer's view.
    test('dragging in the view of the observer moves the source up and down', async ({ page }) => {
      await openSim(page);
      await tid(page, 'sky').scrollIntoViewIfNeeded();
      const box = await tid(page, 'sky').boundingBox();
      const unit = await page.evaluate(() => window.sim008.layout().sky.unit);
      const at = (offset) => [box.x + box.width / 2 + 40, box.y + box.height / 2 - offset * unit];
      await page.mouse.move(...at(-1));
      await page.mouse.down();
      await page.mouse.move(...at(1.5), { steps: 5 });
      expect((await state(page)).offset).toBeCloseTo(1.5, 1);
      await page.mouse.move(...at(0), { steps: 3 });
      await page.mouse.up();
      expect(Math.abs((await state(page)).offset)).toBeLessThan(0.05);
      await page.mouse.move(...at(-1.5), { steps: 3 });
      expect(Math.abs((await state(page)).offset)).toBeLessThan(0.05);
    });

    // SIM-008.3: the mass, and SIM-008.8: the presets.
    test('the mass and the presets change both views and the values at once', async ({ page }) => {
      await openSim(page);
      const first = await pictures(page);
      await tid(page, 'mass').press('End');
      expect((await state(page)).massFactor).toBe(4);
      await expect(value(page, 'einstein')).toHaveText('4.32″');
      await expect(value(page, 'mass')).toHaveText(`7.44${NBSP}${SK['sim008.unit.trillion']}`);
      const heavy = await pictures(page);
      expect(heavy[0]).not.toBe(first[0]);
      expect(heavy[1]).not.toBe(first[1]);
      await tid(page, 'mass').press('Home');
      await expect(value(page, 'einstein')).toHaveText('1.08″');
      await choose(page, 'cluster');
      expect(await state(page)).toMatchObject({ preset: 'cluster', massFactor: 1, offset: -1 });
      await expect(tid(page, 'mass')).toHaveValue('0');
      await expect(tid(page, 'scrub-readout')).toHaveText('−46.2″');
      await choose(page, 'star');
      await expect(tid(page, 'mass-readout')).toContainText('0.300');
    });

    test('reset restores the initial state exactly', async ({ page }) => {
      await openSim(page);
      const initial = await snapshot(page);
      await choose(page, 'star');
      await tid(page, 'mass').press('End');
      await tid(page, 'scrub').press('End');
      await tid(page, 'undeflected').click();
      await tid(page, 'labels-switch').click();
      await tid(page, 'reset').click();
      expect(await snapshot(page)).toEqual(initial);
      expect(await clock(page)).toMatchObject({ time: 5, state: 'stopped' });
    });

    test('is operated by keyboard in the order it is seen', async ({ page }) => {
      await openSim(page);
      await tid(page, 'undeflected').focus();
      const order = ['reset', 'play-toggle', 'scrub', 'mass', ...PRESETS.map((p) => `preset-${p}`)];
      for (const id of [...order, 'labels-switch']) {
        await page.keyboard.press('Tab');
        await expect(tid(page, id)).toBeFocused();
        const ring = await tid(page, id).evaluate((e) => getComputedStyle(e).outlineStyle);
        expect(ring, id).not.toBe('none');
      }
      await tid(page, 'preset-star').press('Enter');
      expect((await state(page)).preset).toBe('star');
      await tid(page, 'undeflected').press('Space');
      expect((await state(page)).undeflected).toBe(false);
    });

    // The step button takes no row of its own, whatever font the system gives the page.
    test('reduced motion: the step button makes the controls no taller', async ({ page }) => {
      for (const family of FONTS) {
        const heights = [];
        for (const reducedMotion of [false, true]) {
          await openSim(page, { reducedMotion });
          if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
          heights.push((await tid(page, 'reset').locator('xpath=../..').boundingBox()).height);
        }
        expect(heights[1], family ?? 'system font').toBeCloseTo(heights[0], 0);
        const [play, scrub, step] = await Promise.all(
          ['play-toggle', 'scrub', 'step'].map((id) => tid(page, id).boundingBox()),
        );
        const middle = scrub.y + scrub.height / 2;
        expect(step.y).toBeLessThanOrEqual(middle);
        expect(step.y + step.height).toBeGreaterThanOrEqual(middle);
        expect(step.y).toBeGreaterThanOrEqual(play.y + play.height);
        expect(step.x).toBeGreaterThanOrEqual(scrub.x + scrub.width);
      }
    });

    // SIM-008.11: the stepped mode.
    test('reduced motion: steps from the first arcs to the ring and back', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      await page.waitForTimeout(200);
      expect((await clock(page)).state).toBe('stopped');
      await expect(tid(page, 'step')).toHaveText(SK['sim008.step']);
      for (const offset of [-0.4, 0, 0.4, 2]) {
        await tid(page, 'step').press('Enter');
        expect((await state(page)).offset).toBeCloseTo(offset, 9);
        expect((await clock(page)).state).not.toBe('running');
      }
      await expect(tid(page, 'step')).toBeDisabled();
    });
  });
}
