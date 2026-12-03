import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import {
  DAY,
  DEFAULT,
  OPENS,
  INSIDE,
  LAST,
  NONE,
  END,
  NBSP,
  openSim,
  state,
  clock,
  value,
  scrubTo,
  setSpeed,
  waitForPhase,
  holdFlightAt,
  windowText,
  at,
} from './sim002-helpers.js';

const toggle = (page) => tid(page, 'play-toggle');
const launch = (page) => tid(page, 'launch');
/** Exactly one of the two time scales carries the marker. */
const active = async (page, scale) => {
  const other = scale === 'orbital' ? 'waiting' : 'orbital';
  await expect(tid(page, `scale-${scale}`)).toContainText(SK['sim002.timescale.active']);
  await expect(tid(page, `scale-${other}`)).not.toContainText(SK['sim002.timescale.active']);
};

/** The colour painted on the stage at the centre of a body of the layout. */
const paintedAt = (page, body) =>
  page.evaluate((name) => {
    const canvas = document.querySelector('[data-testid="stage"]');
    const point = window.sim002.layout()[name];
    const scale = canvas.width / canvas.getBoundingClientRect().width;
    const pixel = canvas
      .getContext('2d')
      .getImageData(Math.round(point.x * scale), Math.round(point.y * scale), 1, 1).data;
    return [...pixel.slice(0, 3)];
  }, body);

/** Everything a reset must restore, and what a picture is compared by. */
const snapshot = (page) =>
  page.evaluate(() => ({
    text: document.body.innerText,
    scrub: document.querySelector('[data-testid="scrub"]').value,
    speed: document.querySelector('[data-testid="speed"]').value,
    canvas: document.querySelector('[data-testid="stage"]').toDataURL(),
  }));

for (const vp of VIEWPORTS) {
  test.describe(`SIM-002 controls at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('play, pause, resume and reset by mouse', async ({ page }) => {
      await openSim(page);
      await toggle(page).click();
      await page.waitForFunction((t) => window.sim002.clock.time > t + 86400, DEFAULT);
      await toggle(page).click();
      const frozen = (await clock(page)).time;
      await page.waitForTimeout(150);
      expect((await clock(page)).time).toBe(frozen);
      await toggle(page).click();
      await page.waitForFunction((t) => window.sim002.clock.time > t, frozen);
      await tid(page, 'reset').click();
      expect(await clock(page)).toMatchObject({ time: DEFAULT, state: 'stopped' });
    });

    test('Tab reaches every control in order, and the keyboard operates each', async ({ page }) => {
      await openSim(page);
      const order = ['reset', 'play-toggle', 'speed', 'scrub', 'launch', 'labels-switch'];
      const seen = [];
      for (let i = 0; i < order.length; i++) {
        await page.keyboard.press('Tab');
        seen.push(
          await page.evaluate(() => {
            const el = document.activeElement;
            const s = getComputedStyle(el);
            return s.outlineStyle !== 'none' ? el.dataset.testid : `no focus ring: ${el.id}`;
          }),
        );
      }
      expect(seen).toEqual(order);
      await toggle(page).press('Space');
      expect((await clock(page)).state).toBe('running');
      await toggle(page).press('Enter');
      expect((await clock(page)).state).toBe('paused');
      await tid(page, 'reset').press('Enter');
      await tid(page, 'speed').press('End');
      expect((await clock(page)).rate).toBe(100 * DAY);
      await tid(page, 'scrub').press('ArrowRight');
      expect((await clock(page)).time).toBe(DEFAULT + DAY);
      await tid(page, 'scrub').press('Home');
      expect((await clock(page)).time).toBe(at(2000, 1, 1));
      await tid(page, 'reset').press('Enter');
      await launch(page).press('Enter');
      expect((await state(page)).phase).toBe('waiting');
      await launch(page).press('Space');
      expect((await state(page)).phase).toBe('idle');
    });

    test('scrub by dragging with the mouse', async ({ page }) => {
      await openSim(page);
      const slider = tid(page, 'scrub');
      await slider.scrollIntoViewIfNeeded();
      const box = await slider.boundingBox();
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width * 0.5, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.1, y, { steps: 5 });
      await page.mouse.up();
      const { time } = await clock(page);
      expect(time).toBeGreaterThan(at(2002, 1, 1));
      expect(time).toBeLessThan(at(2008, 1, 1));
    });

    test('launch outside a window: waits at 100 d/s and departs on the opening date', async ({
      page,
    }) => {
      await openSim(page);
      await active(page, 'orbital');
      await launch(page).click();
      await active(page, 'waiting');
      await expect(launch(page)).toHaveText(SK['sim002.cancel']);
      await expect(value(page, 'status')).toHaveText(SK['sim002.status.waiting']);
      expect(await clock(page)).toMatchObject({ rate: 100 * DAY, state: 'running' });
      await waitForPhase(page, 'departing');
      const s = await state(page);
      expect(s.time - s.elapsed).toBe(OPENS);
      await active(page, 'orbital');
      await expect(launch(page)).toHaveText(SK['sim002.launch']);
      await expect(launch(page)).toBeDisabled();
      expect((await clock(page)).rate).toBe(10 * DAY);
    });

    test('the wait can be paused, resumed, cancelled, and ended by scrub or reset', async ({
      page,
    }) => {
      await openSim(page);
      await launch(page).click();
      await toggle(page).click();
      const held = (await clock(page)).time;
      await page.waitForTimeout(150);
      expect((await clock(page)).time).toBe(held);
      expect((await state(page)).phase).toBe('waiting');
      await toggle(page).click();
      await page.waitForFunction((t) => window.sim002.clock.time > t, held);
      await launch(page).click();
      const cancelled = await clock(page);
      expect(cancelled).toMatchObject({ state: 'stopped', rate: 10 * DAY });
      expect(cancelled.time).toBeGreaterThan(held);
      expect(cancelled.time).toBeLessThan(OPENS);
      await launch(page).click();
      await scrubTo(page, at(2027, 5, 5));
      expect(await state(page)).toMatchObject({ phase: 'idle', time: at(2027, 5, 5) });
      await launch(page).click();
      await tid(page, 'reset').click();
      expect(await state(page)).toMatchObject({ phase: 'idle', time: DEFAULT });
    });

    test('launch inside a window: departs at once; the readouts follow the state', async ({
      page,
    }) => {
      await openSim(page);
      await scrubTo(page, INSIDE);
      await expect(value(page, 'window')).toHaveText(windowText('closesIn', 38));
      await launch(page).click();
      await expect(value(page, 'status')).toHaveText(SK['sim002.status.departing']);
      await expect(launch(page)).toBeDisabled();
      await expect(tid(page, 'label-ship')).toBeVisible();
      await holdFlightAt(page, 100);
      const s = await state(page);
      await expect(value(page, 'status')).toHaveText(SK['sim002.status.flying']);
      await expect(value(page, 'elapsed')).toHaveText('100');
      await expect(value(page, 'total')).toHaveText(String(s.total / DAY));
      await expect(value(page, 'distance')).toHaveText((s.distance / 1e9).toFixed(1));
      await expect(value(page, 'oneWay')).toHaveText((s.oneWay / 60).toFixed(1));
      await expect(value(page, 'roundTrip')).toHaveText((s.roundTrip / 60).toFixed(1));
      expect(s.distance).toBeGreaterThan(1e9);
      for (const [row, unit] of [
        ['elapsed', 'units.day'],
        ['total', 'units.day'],
        ['distance', 'units.millionKm'],
        ['oneWay', 'units.minute'],
        ['roundTrip', 'units.minute'],
      ]) {
        await expect(page.locator(`[data-row="${row}"] .unit`)).toHaveText(SK[unit]);
      }
      await expect(tid(page, 'cmp-time-flight')).toHaveText(
        `${s.total / DAY}${NBSP}${SK['units.day']}`,
      );
      await expect(tid(page, 'cmp-phase-flight')).toHaveText(`63${SK['units.degree']}`);
      await expect(tid(page, 'cmp-repeat-flight')).toHaveText(`760${NBSP}${SK['units.day']}`);
    });

    test('before a launch and after the last window the comparison has no value', async ({
      page,
    }) => {
      await openSim(page);
      for (const id of ['cmp-time-flight', 'cmp-phase-flight', 'cmp-repeat-flight']) {
        await expect(tid(page, id)).toHaveText(SK['panel.noValue']);
      }
      await scrubTo(page, LAST);
      await launch(page).click();
      await expect(tid(page, 'cmp-time-flight')).toContainText(SK['units.day']);
      await expect(tid(page, 'cmp-repeat-flight')).toHaveText(SK['panel.noValue']);
    });

    test('the ship reaches Mars on the arrival date at the fastest speed', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, INSIDE);
      await setSpeed(page, 100);
      await launch(page).click();
      const { total } = await state(page);
      await waitForPhase(page, 'arrived');
      expect(await clock(page)).toMatchObject({ time: INSIDE + total, state: 'paused' });
      await expect(value(page, 'status')).toHaveText(SK['sim002.status.arrived']);
      const gap = await page.evaluate(() => {
        const { ship, mars } = window.sim002.layout();
        return Math.hypot(ship.x - mars.x, ship.y - mars.y);
      });
      expect(gap).toBeLessThan(0.01);
      await expect(launch(page)).toBeEnabled();
      await toggle(page).click();
      await waitForPhase(page, 'idle');
      await expect(tid(page, 'label-ship')).toBeHidden();
    });

    test('the planets and the ship are painted on the stage, also at arrival', async ({ page }) => {
      await openSim(page);
      await holdFlightAt(page, 100);
      expect(await paintedAt(page, 'earth')).toEqual([105, 180, 238]);
      expect(await paintedAt(page, 'mars')).toEqual([226, 141, 101]);
      expect(await paintedAt(page, 'ship')).toEqual([244, 241, 255]);
      const { total } = await state(page);
      await scrubTo(page, INSIDE + total);
      expect(await paintedAt(page, 'ship')).toEqual([244, 241, 255]);
    });

    test('the speed slider works with the mouse', async ({ page }) => {
      await openSim(page);
      const slider = tid(page, 'speed');
      await slider.scrollIntoViewIfNeeded();
      const box = await slider.boundingBox();
      await page.mouse.click(box.x + box.width - 2, box.y + box.height / 2);
      expect((await clock(page)).rate).toBe(100 * DAY);
      await page.mouse.click(box.x + 2, box.y + box.height / 2);
      expect((await clock(page)).rate).toBe(10 * DAY);
    });

    test('scrubbing moves along the flight; leaving it removes it for good', async ({ page }) => {
      await openSim(page);
      await holdFlightAt(page, 100);
      await scrubTo(page, INSIDE + 200 * DAY);
      await expect(value(page, 'elapsed')).toHaveText('200');
      await scrubTo(page, INSIDE - DAY);
      await expect(tid(page, 'label-ship')).toBeHidden();
      await scrubTo(page, INSIDE + 100 * DAY);
      await expect(value(page, 'elapsed')).toHaveText(SK['panel.noValue']);
      await expect(tid(page, 'label-ship')).toBeHidden();
    });

    test('no stale geometry after a flight or a reset', async ({ page }) => {
      await openSim(page);
      const initial = await snapshot(page);
      await scrubTo(page, at(2029, 5, 1));
      const clean = await snapshot(page);
      await holdFlightAt(page, 150);
      expect((await snapshot(page)).canvas).not.toBe(initial.canvas);
      await scrubTo(page, at(2029, 5, 1));
      expect((await snapshot(page)).canvas).toBe(clean.canvas);
      await holdFlightAt(page, 150);
      await tid(page, 'reset').click();
      expect(await snapshot(page)).toEqual(initial);
    });

    test('reset restores every state and control', async ({ page }) => {
      await openSim(page);
      const initial = await snapshot(page);
      await setSpeed(page, 50);
      await launch(page).click();
      await waitForPhase(page, 'departing');
      await tid(page, 'reset').click();
      expect(await snapshot(page)).toEqual(initial);
    });

    test('no further window: launch is unavailable and the status says why', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, NONE);
      await expect(launch(page)).toBeDisabled();
      await expect(value(page, 'status')).toHaveText(SK['sim002.status.noWindow']);
      await expect(value(page, 'window')).toHaveText(SK['sim002.window.none']);
    });

    test('end of the date range: the status says so, play and launch are unavailable', async ({
      page,
    }) => {
      await openSim(page);
      await scrubTo(page, END);
      await expect(value(page, 'status')).toHaveText(SK['sim002.status.ended']);
      await expect(toggle(page)).toBeDisabled();
      await expect(launch(page)).toBeDisabled();
    });

    test('reduced motion: nothing moves on its own; wait and flight are stepped', async ({
      page,
    }) => {
      await openSim(page, { reducedMotion: true });
      await expect(tid(page, 'step')).toBeVisible();
      await expect(tid(page, 'step')).toBeDisabled();
      await launch(page).click();
      await page.waitForTimeout(300);
      expect((await clock(page)).time).toBe(DEFAULT);
      for (let i = 0; i < 4; i++) await tid(page, 'step').press('Enter');
      expect(await clock(page)).toMatchObject({ time: OPENS, state: 'paused' });
      expect((await state(page)).phase).toBe('departing');
      for (let i = 0; i < 4; i++) await tid(page, 'step').click();
      expect((await state(page)).phase).toBe('arrived');
      await expect(tid(page, 'step')).toBeDisabled();
    });
  });
}
