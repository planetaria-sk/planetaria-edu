import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import {
  NBSP,
  PRESETS,
  choose,
  clock,
  openSim,
  scrubShare,
  state,
  text,
} from './sim004-helpers.js';

const toggle = (page) => tid(page, 'play-toggle');
const waitForTime = (page, time) =>
  page.waitForFunction((t) => window.sim004.clock.time >= t, time, { timeout: 15000 });
const snapshot = (page) =>
  page.evaluate(() => ({
    text: document.body.innerText,
    inputs: [...document.querySelectorAll('input')].map((e) => [e.value, e.max, e.checked]),
    pressed: [...document.querySelectorAll('[aria-pressed]')].map((e) =>
      e.getAttribute('aria-pressed'),
    ),
    picture: document.querySelector('[data-testid="stage"]').toDataURL(),
  }));

for (const vp of VIEWPORTS) {
  test.describe(`SIM-004 controls at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('start stopped with the car, and nothing moves on its own', async ({ page }) => {
      await openSim(page);
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped', rate: 5 });
      await expect(tid(page, 'preset-car')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('[aria-pressed="true"]')).toHaveCount(1);
      await expect(tid(page, 'scrub-readout')).toHaveText(`0.0${NBSP}${SK['units.second']}`);
      await expect(tid(page, 'clear')).toBeDisabled();
      await expect(tid(page, 'step')).toBeHidden();
      await page.waitForTimeout(300);
      expect((await clock(page)).time).toBe(0);
    });

    test('play, pause, resume and reset', async ({ page }) => {
      await openSim(page);
      await toggle(page).click();
      await waitForTime(page, 3);
      await toggle(page).click();
      const paused = await clock(page);
      expect(paused.state).toBe('paused');
      await page.waitForTimeout(200);
      expect(await clock(page)).toEqual(paused);
      await expect(toggle(page)).toHaveText(SK['controls.resume']);
      await toggle(page).click();
      await waitForTime(page, paused.time + 3);
      await tid(page, 'reset').click();
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped' });
    });

    // SIM-004.12: the time scale is stated, and its change is stated where it happens.
    test('states the time scale of the speed chosen', async ({ page }) => {
      await openSim(page);
      for (const preset of PRESETS) {
        await choose(page, preset);
        const slow = ['car', 'plane', 'mach3', 'mach10'].includes(preset);
        await expect(tid(page, 'scale-time')).toHaveText(
          slow
            ? text('timescale.fall', { seconds: '5' })
            : text('timescale.orbit', { minutes: '10' }),
        );
        expect(await clock(page)).toMatchObject({
          time: 0,
          state: 'stopped',
          rate: slow ? 5 : 600,
        });
      }
    });

    test('the scrub slider drags through the run of the speed chosen', async ({ page }) => {
      await openSim(page);
      for (const [preset, unit] of [
        ['mach10', SK['units.second']],
        ['tenKm', SK['units.minute']],
        ['car', SK['units.second']],
      ]) {
        await choose(page, preset);
        await tid(page, 'scrub').press('End');
        const now = await clock(page);
        expect(now).toMatchObject({ finished: true, time: now.end });
        await expect(toggle(page)).toBeDisabled();
        await expect(tid(page, 'scrub-readout')).toContainText(`${NBSP}${unit}`);
        await tid(page, 'scrub').press('ArrowLeft');
        const back = await clock(page);
        expect(back.time / back.end).toBeCloseTo(0.999, 5);
        await tid(page, 'scrub').press('Home');
        expect(await clock(page)).toMatchObject({ time: 0, finished: false });
        await expect(toggle(page)).toBeEnabled();
      }
    });

    // SIM-004.11.
    test('choosing a speed loads the cannon; one control clears the shots', async ({ page }) => {
      await openSim(page);
      await choose(page, 'mach3');
      await toggle(page).click();
      await waitForTime(page, 2);
      await choose(page, 'tenKm');
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped' });
      expect((await state(page)).fired).toEqual(['mach3']);
      await expect(tid(page, 'clear')).toBeEnabled();
      await scrubShare(page, 0.5);
      await tid(page, 'clear').click();
      expect(await state(page)).toMatchObject({ preset: 'tenKm', time: 0, fired: [] });
      await expect(tid(page, 'clear')).toBeDisabled();
    });

    test('reset restores the initial state exactly', async ({ page }) => {
      await openSim(page);
      const initial = await snapshot(page);
      await choose(page, 'tenKm');
      await scrubShare(page, 1);
      await choose(page, 'escape');
      await toggle(page).click();
      await tid(page, 'labels-switch').click();
      await tid(page, 'reset').click();
      expect(await snapshot(page)).toEqual(initial);
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped', rate: 5 });
    });

    test('is operated by keyboard in the order it is seen', async ({ page }) => {
      await openSim(page);
      await scrubShare(page, 0.5);
      await tid(page, 'reset').focus();
      const order = ['play-toggle', 'scrub', ...PRESETS.map((p) => `preset-${p}`), 'clear'];
      for (const id of [...order, 'labels-switch']) {
        await page.keyboard.press('Tab');
        await expect(tid(page, id)).toBeFocused();
        const ring = await tid(page, id).evaluate((e) => getComputedStyle(e).outlineStyle);
        expect(ring, id).not.toBe('none');
      }
      await tid(page, 'preset-circular').press('Enter');
      expect((await state(page)).preset).toBe('circular');
      await tid(page, 'preset-escape').press('Space');
      expect((await state(page)).preset).toBe('escape');
    });

    // SIM-004.12: a stepped mode for reduced motion.
    test('reduced motion: steps through the quarters of a run', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      await page.waitForTimeout(200);
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped' });
      await expect(tid(page, 'step')).toHaveText(SK['sim004.step']);
      for (const share of [0.25, 0.5, 0.75, 1]) {
        await tid(page, 'step').press('Enter');
        const now = await clock(page);
        expect(now.time / now.end).toBeCloseTo(share, 9);
        expect(now.state).toBe('stopped');
      }
      await expect(tid(page, 'step')).toBeDisabled();
      await choose(page, 'plane');
      await expect(tid(page, 'step')).toBeEnabled();
      await toggle(page).click();
      await waitForTime(page, 1);
    });
  });
}
