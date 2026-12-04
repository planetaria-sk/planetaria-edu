import { test, expect } from '@playwright/test';
import { VIEWPORTS, tid } from './helpers.js';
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
  snapshot,
  text,
} from './sim009-helpers.js';

const toggle = (page) => tid(page, 'play-toggle');

for (const vp of VIEWPORTS) {
  test.describe(`SIM-009 controls at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('play, pause, resume and reset by mouse', async ({ page }) => {
      await openSim(page);
      await toggle(page).click();
      await page.waitForFunction((d) => window.sim009.clock.time > d, DAY);
      await toggle(page).click();
      const frozen = (await clock(page)).time;
      await page.waitForTimeout(150);
      expect((await clock(page)).time).toBe(frozen);
      await toggle(page).click();
      await page.waitForFunction((t) => window.sim009.clock.time > t, frozen);
      await tid(page, 'reset').click();
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped' });
    });

    test('scrub, speed, trace and view work; reset restores all', async ({ page }) => {
      await openSim(page);
      const initial = await snapshot(page);
      await scrubTo(page, AT_OPPOSITION);
      await expect(value(page, 'time')).toHaveText('150');
      await expect(tid(page, 'scrub-readout')).toContainText('150');

      await setSpeed(page, 40);
      expect((await clock(page)).rate).toBe(40 * DAY);
      await expect(tid(page, 'timescale')).toHaveText(text('timescale')?.replace('{days}', '40'));

      const without = (await snapshot(page)).pictures;
      await tid(page, 'trace-switch').click();
      expect((await state(page)).trace).toBe(true);
      const traced = (await snapshot(page)).pictures;
      expect(traced[2]).not.toBe(without[2]);
      // The trace belongs to the view with the Earth in the middle, the third canvas.
      expect(traced.filter((_, i) => i !== 2)).toEqual(without.filter((_, i) => i !== 2));

      await tid(page, 'show').selectOption('geo');
      expect((await state(page)).shown).toBe('geo');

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
        'link-real',
        'scene-mars',
        'scene-venus',
        'reset',
        'play-toggle',
        'speed',
        'scrub',
        'show',
        'trace-switch',
        'labels-switch',
      ];
      const seen = [];
      for (let i = 0; i < order.length; i++) {
        await page.keyboard.press('Tab');
        seen.push(await page.evaluate(() => document.activeElement?.dataset?.testid));
      }
      expect(seen).toEqual(order);
      await toggle(page).press('Enter');
      expect((await clock(page)).state).toBe('running');
      await toggle(page).press('Enter');
      await tid(page, 'scrub').press('ArrowRight');
      await tid(page, 'speed').press('End');
      expect((await clock(page)).rate).toBe(40 * DAY);
      await tid(page, 'trace-switch').press('Space');
      await expect(tid(page, 'trace-switch')).toBeChecked();
      // Typing selects in a closed list on every platform; the arrow keys open it on some.
      await tid(page, 'show').focus();
      await page.keyboard.type(text('view.geo').slice(0, 3));
      expect((await state(page)).shown).toBe('geo');
    });

    test('with reduced motion nothing moves alone; steps visit the instants', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      await page.waitForTimeout(300);
      expect((await clock(page)).time).toBe(0);
      const step = tid(page, 'step');
      await expect(step).toBeVisible();
      await expect(step).toHaveText(text('step'));
      for (const [days, motion] of [
        ['114', 'station'],
        ['150', 'retrograde'],
        ['186', 'station'],
        ['300', 'direct'],
      ]) {
        await step.click();
        await expect(value(page, 'time')).toHaveText(days);
        await expect(value(page, 'motion')).toHaveText(text(`motion.${motion}`));
      }
      await expect(step).toBeDisabled();
      await expect(tid(page, 'label-sky-geo-station2')).toBeVisible();
    });
  });
}
