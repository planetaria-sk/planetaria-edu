import { test, expect } from '@playwright/test';
import { SK, openShowcase, clockState, setRange, tid } from './helpers.js';

const toggle = (page) => tid(page, 'play-toggle');

test.describe('playback controls bound to the clock', () => {
  test('initial state: stopped at 0, the button offers Play, scrub at 0', async ({ page }) => {
    await openShowcase(page, { query: '?end=20' });
    expect(await clockState(page)).toMatchObject({ time: 0, state: 'stopped', finished: false });
    await expect(toggle(page)).toHaveText(SK['controls.play']);
    await expect(toggle(page)).toHaveAttribute('data-state', 'stopped');
    await expect(tid(page, 'scrub')).toHaveValue('0');
  });

  test('play: the clock runs and time increases', async ({ page }) => {
    await openShowcase(page, { query: '?end=20' });
    await toggle(page).click();
    expect((await clockState(page)).state).toBe('running');
    await expect(toggle(page)).toHaveText(SK['controls.pause']);
    await expect(toggle(page)).toHaveAttribute('data-state', 'running');
    await page.waitForFunction(() => window.showcase.clock.time > 0.2);
  });

  test('pause: the clock freezes at an exact time', async ({ page }) => {
    await openShowcase(page, { query: '?end=20' });
    await toggle(page).click();
    await page.waitForFunction(() => window.showcase.clock.time > 0.2);
    await toggle(page).click();
    const frozen = await clockState(page);
    expect(frozen.state).toBe('paused');
    await expect(toggle(page)).toHaveText(SK['controls.resume']);
    await page.waitForTimeout(300);
    expect((await clockState(page)).time).toBe(frozen.time);
  });

  test('resume: time continues from the frozen value', async ({ page }) => {
    await openShowcase(page, { query: '?end=20' });
    await toggle(page).click();
    await page.waitForFunction(() => window.showcase.clock.time > 0.2);
    await toggle(page).click();
    const frozen = (await clockState(page)).time;
    await toggle(page).click();
    expect((await clockState(page)).state).toBe('running');
    await page.waitForFunction((t) => window.showcase.clock.time > t + 0.1, frozen);
  });

  test('reset: time, state, scrub, step count and the rate slider return exactly to the initial state', async ({
    page,
  }) => {
    await openShowcase(page, { query: '?end=20' });
    const rate = tid(page, 'rate-slider');
    const initialRate = await rate.inputValue();
    await setRange(rate, 5);
    await toggle(page).click();
    await page.waitForFunction(() => window.showcase.clock.time > 0.5);
    await tid(page, 'reset').click();
    expect(await clockState(page)).toMatchObject({
      time: 0,
      state: 'stopped',
      finished: false,
      rate: 1,
    });
    await expect(toggle(page)).toHaveText(SK['controls.play']);
    await expect(tid(page, 'scrub')).toHaveValue('0');
    await expect(rate).toHaveValue(initialRate);
    await expect(page.locator('[data-row="steps"] .value')).toHaveText('0');
    await expect(page.locator('[data-row="time"] .value')).toHaveText('0.000');
  });

  test('reset restores ALL parameters (PL-4.2): both sliders, their readouts and the panel rows', async ({
    page,
  }) => {
    await openShowcase(page, { query: '?end=20' });
    const rate = tid(page, 'rate-slider');
    const magnitude = tid(page, 'magnitude-slider');
    const initial = {
      rate: await rate.inputValue(),
      magnitude: await magnitude.inputValue(),
      rateReadout: await tid(page, 'rate-slider-readout').locator('.value').textContent(),
      magnitudeReadout: await tid(page, 'magnitude-slider-readout').locator('.value').textContent(),
      rateRow: await page.locator('[data-row="rate"] .value').textContent(),
      magnitudeRow: await page.locator('[data-row="magnitude"] .value').textContent(),
    };
    await setRange(rate, 7);
    await setRange(magnitude, 8);
    await tid(page, 'play-toggle').click();
    await page.waitForFunction(() => window.showcase.clock.time > 0.3);
    // A value stated as undefined is a parameter too: reset must bring the number back.
    await page.evaluate(() => window.showcase.panel.setValue('magnitude', null));
    await tid(page, 'reset').click();
    await expect(rate).toHaveValue(initial.rate);
    await expect(magnitude).toHaveValue(initial.magnitude);
    await expect(tid(page, 'rate-slider-readout').locator('.value')).toHaveText(
      initial.rateReadout,
    );
    await expect(tid(page, 'magnitude-slider-readout').locator('.value')).toHaveText(
      initial.magnitudeReadout,
    );
    await expect(page.locator('[data-row="rate"] .value')).toHaveText(initial.rateRow);
    await expect(page.locator('[data-row="magnitude"] .value')).toHaveText(initial.magnitudeRow);
  });

  test('scrub: the clock time follows the slider in the stopped, running and paused states', async ({
    page,
  }) => {
    await openShowcase(page, { query: '?end=20' });
    const scrub = tid(page, 'scrub');
    await setRange(scrub, 7.5);
    expect(await clockState(page)).toMatchObject({ time: 7.5, state: 'stopped' });
    await toggle(page).click();
    await setRange(scrub, 12);
    const running = await clockState(page);
    expect(running.state).toBe('running');
    expect(running.time).toBeGreaterThanOrEqual(12);
    await toggle(page).click();
    await setRange(scrub, 3);
    expect(await clockState(page)).toMatchObject({ time: 3, state: 'paused' });
  });

  test('the scrub slider follows the clock while it runs', async ({ page }) => {
    await openShowcase(page, { query: '?end=20' });
    await toggle(page).click();
    await page.waitForFunction(
      () => Number(document.querySelector('[data-testid="scrub"]').value) > 0.2,
    );
  });

  test('finish: the clock stops at the end time, Play is disabled, Reset still works', async ({
    page,
  }) => {
    await openShowcase(page, { query: '?end=2' });
    await setRange(tid(page, 'scrub'), 1.9);
    await toggle(page).click();
    await page.waitForFunction(() => window.showcase.clock.finished);
    expect(await clockState(page)).toMatchObject({ time: 2, state: 'stopped', finished: true });
    await expect(toggle(page)).toBeDisabled();
    await expect(toggle(page)).toHaveAttribute('data-state', 'finished');
    await expect(tid(page, 'reset')).toBeEnabled();
    await tid(page, 'reset').click();
    expect(await clockState(page)).toMatchObject({ time: 0, state: 'stopped', finished: false });
    await expect(toggle(page)).toBeEnabled();
  });

  test('scrubbing back from the finished state clears it and leaves the clock not running', async ({
    page,
  }) => {
    await openShowcase(page, { query: '?end=2' });
    await setRange(tid(page, 'scrub'), 2);
    expect((await clockState(page)).finished).toBe(true);
    await setRange(tid(page, 'scrub'), 1);
    expect(await clockState(page)).toMatchObject({ time: 1, finished: false, running: false });
    await expect(toggle(page)).toBeEnabled();
  });

  test('the rate slider sets the clock rate; the panel shows the same stated scale', async ({
    page,
  }) => {
    await openShowcase(page, { query: '?end=100000' });
    const rate = tid(page, 'rate-slider');
    await rate.focus();
    await page.keyboard.press('ArrowRight');
    expect((await clockState(page)).rate).toBeCloseTo(1.1, 9);
    await expect(tid(page, 'rate-slider-readout').locator('.value')).toHaveText('1.1');
    await expect(page.locator('[data-row="rate"] .value')).toHaveText('1.1');
  });

  test('at rate 10 simulation time advances about ten times faster than at rate 1', async ({
    page,
  }) => {
    await openShowcase(page, { query: '?end=100000' });
    await toggle(page).click();
    const gain = async (ms) => {
      const t0 = (await clockState(page)).time;
      await page.waitForTimeout(ms);
      return (await clockState(page)).time - t0;
    };
    const slow = await gain(500);
    await setRange(tid(page, 'rate-slider'), 10);
    const fast = await gain(500);
    expect(fast / slow).toBeGreaterThan(7);
    expect(fast / slow).toBeLessThan(13);
  });
});
