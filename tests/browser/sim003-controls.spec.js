import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import {
  DAY,
  PERIOD,
  B_END,
  compare,
  openSim,
  state,
  clock,
  scrubTo,
  setEccentricity,
  setInterval,
  setSpeed,
  waitForTime,
  s,
} from './sim003-helpers.js';

const toggle = (page) => tid(page, 'play-toggle');

for (const vp of VIEWPORTS) {
  test.describe(`SIM-003 controls at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('start stopped at the approved defaults, with values and units', async ({ page }) => {
      await openSim(page);
      expect(await clock(page)).toEqual({
        time: 0,
        state: 'stopped',
        rate: 20 * DAY,
        finished: false,
      });
      await expect(tid(page, 'eccentricity-readout')).toHaveText(/^0\.50/);
      await expect(tid(page, 'interval-readout')).toHaveText(`60\u00a0${SK['units.day']}`);
      await expect(tid(page, 'speed-readout')).toHaveText(`20\u00a0${SK['units.dayPerSecond']}`);
      await expect(tid(page, 'scrub-readout')).toHaveText(`0\u00a0${SK['units.day']}`);
      await expect(page.getByTestId('scale-time')).toHaveText(s('timescale', { days: '20' }));
      for (const [id, key] of [
        ['eccentricity', 'sim003.eccentricity'],
        ['interval', 'sim003.interval'],
        ['speed', 'sim003.speed'],
      ]) {
        await expect(page.getByRole('slider', { name: SK[key], exact: true })).toHaveAttribute(
          'data-testid',
          id,
        );
      }
      await page.waitForTimeout(300);
      expect((await clock(page)).time).toBe(0);
    });

    test('play, pause, resume and reset', async ({ page }) => {
      await openSim(page);
      await toggle(page).click();
      await waitForTime(page, 5 * DAY);
      await toggle(page).click();
      const paused = await clock(page);
      expect(paused.state).toBe('paused');
      await page.waitForTimeout(200);
      expect(await clock(page)).toEqual(paused);
      await expect(toggle(page)).toHaveText(SK['controls.resume']);
      await toggle(page).click();
      await waitForTime(page, paused.time + 5 * DAY);
      await tid(page, 'reset').click();
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped' });
    });

    test('the scrub slider drags through the whole period', async ({ page }) => {
      await openSim(page);
      await tid(page, 'scrub').press('End');
      expect((await clock(page)).finished).toBe(true);
      await expect(tid(page, 'scrub-readout')).toHaveText(`365\u00a0${SK['units.day']}`);
      await expect(toggle(page)).toBeDisabled();
      await tid(page, 'scrub').press('Home');
      expect(await clock(page)).toMatchObject({ time: 0, finished: false });
      await expect(toggle(page)).toBeEnabled();
    });

    test('the speed slider changes the rate and the stated time scale, not the time', async ({
      page,
    }) => {
      await openSim(page);
      await scrubTo(page, 100 * DAY);
      for (const days of [10, 40, 80]) {
        await setSpeed(page, days);
        expect(await clock(page)).toMatchObject({ time: 100 * DAY, rate: days * DAY });
        await expect(page.getByTestId('scale-time')).toHaveText(
          s('timescale', { days: String(days) }),
        );
      }
    });

    // SIM-003.7 and SIM-003.11
    test('eccentricity and interval start the comparison afresh and stop the clock', async ({
      page,
    }) => {
      await openSim(page);
      for (const change of [
        () => setEccentricity(page, 0.8),
        () => setInterval(page, 15),
        () => setInterval(page, 90),
        () => setEccentricity(page, 0),
      ]) {
        await scrubTo(page, PERIOD);
        await compare(page);
        await scrubTo(page, 200 * DAY);
        await toggle(page).click();
        await change();
        await expect(tid(page, 'cmp-area-a')).toBeHidden();
        await expect(tid(page, 'cmp-area-b')).toBeHidden();
        expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped' });
        expect((await state(page)).ratio).toBeNull();
        await expect(tid(page, 'compare')).toBeVisible();
        await expect(tid(page, 'compare')).toBeDisabled();
        await expect(tid(page, 'comparison-equals')).toBeHidden();
        await scrubTo(page, PERIOD);
        expect((await state(page)).ratio).toBeCloseTo(1, 12);
      }
      await expect(tid(page, 'eccentricity-readout')).toHaveText(/^0\.00/);
      await expect(tid(page, 'interval-readout')).toHaveText(`90\u00a0${SK['units.day']}`);
    });

    test('reset restores time, sliders and labels exactly', async ({ page }) => {
      await openSim(page);
      const initial = await page.evaluate(() => document.body.innerText);
      await setEccentricity(page, 0.8);
      await setInterval(page, 15);
      await setSpeed(page, 80);
      await scrubTo(page, PERIOD);
      await tid(page, 'labels-switch').click();
      await tid(page, 'reset').click();
      expect(await page.evaluate(() => document.body.innerText)).toBe(initial);
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped', rate: 20 * DAY });
      await expect(tid(page, 'eccentricity')).toHaveValue('0.5');
      await expect(tid(page, 'interval')).toHaveValue('60');
      await expect(tid(page, 'labels-switch')).toBeChecked();
    });

    test('reset and scrubbing back before the end of a sweep give the button back', async ({
      page,
    }) => {
      await openSim(page);
      await scrubTo(page, PERIOD);
      await compare(page);
      // Just after the end of the second sweep: the comparison stays.
      await scrubTo(page, B_END() + DAY / 10);
      await expect(tid(page, 'comparison-equals')).toBeVisible();
      await scrubTo(page, B_END() - DAY);
      await expect(tid(page, 'compare')).toBeDisabled();
      await expect(tid(page, 'comparison-equals')).toBeHidden();
      await expect(tid(page, 'cmp-area-a')).toBeHidden();
      await scrubTo(page, PERIOD);
      await expect(tid(page, 'compare')).toBeEnabled();
      await expect(tid(page, 'cmp-area-a')).toBeHidden();
      await compare(page);
      await tid(page, 'reset').click();
      await expect(tid(page, 'compare')).toBeDisabled();
      await expect(tid(page, 'comparison-equals')).toBeHidden();
      await expect(tid(page, 'cmp-area-b')).toBeHidden();
      expect((await state(page)).comparison.requested).toBe(false);
    });

    test('the comparison takes about 1.5 s of real time, also while the run goes on', async ({
      page,
    }) => {
      await openSim(page);
      await scrubTo(page, B_END() + DAY);
      await toggle(page).click();
      await tid(page, 'compare').click();
      await page.waitForFunction(() => {
        const { progress } = window.sim003.session.getState().comparison;
        return progress > 0 && progress < 1;
      });
      await expect(tid(page, 'comparison-equals')).toBeHidden();
      await expect(tid(page, 'comparison-equals')).toBeVisible({ timeout: 5000 });
    });

    test('the comparison is asked for by keyboard, after the label switch', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, PERIOD);
      await tid(page, 'labels-switch').focus();
      await page.keyboard.press('Tab');
      await expect(tid(page, 'compare')).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(tid(page, 'comparison-equals')).toBeVisible({ timeout: 5000 });
    });

    test('is operated by keyboard in the order it is seen', async ({ page }) => {
      await openSim(page);
      await tid(page, 'reset').focus();
      for (const id of ['play-toggle', 'speed', 'scrub', 'eccentricity', 'interval']) {
        await page.keyboard.press('Tab');
        await expect(tid(page, id)).toBeFocused();
        const ring = await tid(page, id).evaluate((e) => getComputedStyle(e).outlineStyle);
        expect(ring, id).not.toBe('none');
      }
      await page.keyboard.press('Tab');
      await expect(tid(page, 'labels-switch')).toBeFocused();
      await tid(page, 'eccentricity').press('ArrowRight');
      expect((await state(page)).eccentricity).toBeCloseTo(0.51, 10);
    });

    test('without reduced motion there is no step button', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'step')).toBeHidden();
    });

    test('reduced motion: the rectangles and the equals sign appear at once', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      await scrubTo(page, PERIOD);
      const shown = await page.evaluate(() => {
        document.querySelector('[data-testid="compare"]').click();
        const shows = (id) =>
          document
            .querySelector(`[data-testid="${id}"]`)
            .checkVisibility({ visibilityProperty: true });
        return {
          comparison: window.sim003.session.getState().comparison,
          sign: shows('comparison-equals'),
          values: [shows('cmp-area-a'), shows('cmp-area-b')],
        };
      });
      expect(shown).toEqual({
        comparison: { available: true, requested: true, progress: 1 },
        sign: true,
        values: [true, true],
      });
    });

    // Amendment A5: as on the two published simulations.
    test('reduced motion: nothing moves on its own; steps go through the milestones', async ({
      page,
    }) => {
      await openSim(page, { reducedMotion: true });
      await page.waitForTimeout(300);
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped' });
      await expect(tid(page, 'step')).toBeVisible();
      await expect(tid(page, 'step')).toHaveText(SK['sim003.step']);
      const phases = [];
      for (let i = 0; i < 7; i++) {
        await tid(page, 'step').press('Enter');
        const now = await state(page);
        phases.push(now.phase);
        expect((await clock(page)).state).toBe('stopped');
        expect(now.comparison.requested).toBe(false);
        if (i === 5) await expect(tid(page, 'compare')).toBeEnabled();
      }
      expect(phases).toEqual([
        'sweepingA',
        'sweepingA',
        'between',
        'sweepingB',
        'sweepingB',
        'swept',
        'finished',
      ]);
      await expect(tid(page, 'step')).toBeDisabled();
      await tid(page, 'reset').click();
      await toggle(page).click();
      await waitForTime(page, DAY);
    });
  });
}
