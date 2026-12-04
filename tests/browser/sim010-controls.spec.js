import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import {
  DAY,
  SPAN,
  AT_OPPOSITION,
  openSim,
  state,
  clock,
  scrubTo,
  setSpeed,
  value,
  words,
  snapshot,
} from './sim010-helpers.js';

const toggle = (page) => tid(page, 'play-toggle');

for (const vp of VIEWPORTS) {
  test.describe(`SIM-010 controls at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('play, pause, resume and reset by mouse', async ({ page }) => {
      await openSim(page);
      await toggle(page).click();
      await page.waitForFunction((d) => window.sim010.clock.time > d, DAY);
      await toggle(page).click();
      const frozen = (await clock(page)).time;
      await page.waitForTimeout(150);
      expect((await clock(page)).time).toBe(frozen);
      await toggle(page).click();
      await page.waitForFunction((t) => window.sim010.clock.time > t, frozen);
      await tid(page, 'reset').click();
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped' });
    });

    test('scrub, speed, opposition and kept lines work; reset restores all', async ({ page }) => {
      await openSim(page);
      const initial = await snapshot(page);
      await scrubTo(page, AT_OPPOSITION);
      await expect(value(page, 'date')).toHaveText(words(19, 2, 2027));
      await expect(tid(page, 'scrub-readout')).toContainText(words(19, 2, 2027));

      await setSpeed(page, 20);
      expect((await clock(page)).rate).toBe(20 * DAY);
      await expect(tid(page, 'timescale')).toHaveText(
        SK['sim010.timescale']?.replace('{days}', '20'),
      );

      const without = (await snapshot(page)).top;
      await tid(page, 'lines-switch').click();
      expect((await state(page)).sightLines).toHaveLength(11);
      expect((await snapshot(page)).top).not.toBe(without);
      await tid(page, 'lines-switch').click();
      expect((await snapshot(page)).top).toBe(without);
      await tid(page, 'lines-switch').click();

      const options = tid(page, 'opposition').locator('option');
      await expect(options).toHaveCount(118);
      await tid(page, 'opposition').selectOption({ label: words(25, 3, 2029) });
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped' });
      await expect(value(page, 'opposition')).toHaveText(words(25, 3, 2029));
      await expect(tid(page, 'scrub-readout')).toContainText(words(15, 12, 2028));

      await tid(page, 'reset').click();
      expect(await snapshot(page)).toEqual(initial);
    });

    test('finishes at the end of the window: play off, reset on', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, SPAN);
      await expect(toggle(page)).toBeDisabled();
      await expect(tid(page, 'reset')).toBeEnabled();
      expect((await state(page)).phase).toBe('finished');
    });

    test('Tab reaches every control in order, and the keyboard operates each', async ({ page }) => {
      await openSim(page);
      const order = [
        'reset',
        'play-toggle',
        'speed',
        'scrub',
        'opposition',
        'lines-switch',
        'labels-switch',
      ];
      const seen = [];
      for (let i = 0; i < order.length; i++) {
        await page.keyboard.press('Tab');
        seen.push(await page.evaluate(() => document.activeElement?.dataset?.testid));
      }
      expect(seen).toEqual(order);
      await tid(page, 'play-toggle').press('Enter');
      expect((await clock(page)).state).toBe('running');
      await tid(page, 'play-toggle').press('Enter');
      await tid(page, 'scrub').press('ArrowRight');
      await tid(page, 'speed').press('End');
      expect((await clock(page)).rate).toBe(20 * DAY);
      await tid(page, 'lines-switch').press('Space');
      await expect(tid(page, 'lines-switch')).toBeChecked();
      const before = (await state(page)).index;
      // Typing selects in a closed list on every platform; the arrow keys open it on some.
      await tid(page, 'opposition').focus();
      await page.keyboard.type('30.');
      expect((await state(page)).index).not.toBe(before);
    });

    test('with reduced motion nothing moves alone; steps visit the instants', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      await page.waitForTimeout(300);
      expect((await clock(page)).time).toBe(0);
      const step = tid(page, 'step');
      await expect(step).toBeVisible();
      await expect(step).toHaveText(SK['sim010.step']);
      for (const [date, motion] of [
        [words(10, 1, 2027), 'station'],
        [words(19, 2, 2027), 'retrograde'],
        [words(1, 4, 2027), 'station'],
        [words(30, 5, 2027), 'direct'],
      ]) {
        await step.click();
        await expect(value(page, 'date')).toHaveText(date);
        await expect(value(page, 'motion')).toHaveText(SK[`sim010.motion.${motion}`]);
      }
      await expect(step).toBeDisabled();
      await expect(tid(page, 'label-station2')).toBeVisible();
    });
  });
}
