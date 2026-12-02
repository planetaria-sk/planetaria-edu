import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import {
  CLEAR,
  DISRUPTED,
  BLOCKED,
  END,
  openSim,
  state,
  clock,
  value,
  scrubTo,
  waitForPhase,
  signalPixels,
  holdSignalAt,
  at,
} from './sim001-helpers.js';

const toggle = (page) => tid(page, 'play-toggle');
const DAY = 86400;

for (const vp of VIEWPORTS) {
  test.describe(`SIM-001 controls at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('play, pause, resume and reset by mouse', async ({ page }) => {
      await openSim(page);
      await toggle(page).click();
      await page.waitForFunction((t) => window.sim001.clock.time > t + 86400, CLEAR);
      await toggle(page).click();
      const frozen = (await clock(page)).time;
      await page.waitForTimeout(150);
      expect((await clock(page)).time).toBe(frozen);
      await toggle(page).click();
      await page.waitForFunction((t) => window.sim001.clock.time > t, frozen);
      await tid(page, 'reset').click();
      expect(await clock(page)).toMatchObject({ time: CLEAR, state: 'stopped' });
    });

    test('Tab reaches every control in order, and the keyboard operates each', async ({ page }) => {
      await openSim(page);
      const order = [
        'reset',
        'play-toggle',
        'scrub',
        'send',
        'sun-switch',
        'preset-nearest',
        'preset-farthest',
      ];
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

      await toggle(page).focus();
      await page.keyboard.press('Space');
      expect((await clock(page)).state).toBe('running');
      await page.keyboard.press('Enter');
      expect((await clock(page)).state).toBe('paused');
      await tid(page, 'reset').focus();
      await page.keyboard.press('Enter');
      expect((await clock(page)).state).toBe('stopped');

      await tid(page, 'scrub').focus();
      await page.keyboard.press('ArrowRight');
      expect((await clock(page)).time).toBe(CLEAR + DAY);
      await page.keyboard.press('Home');
      expect((await clock(page)).time).toBe(at(2000, 1, 1));
      await page.keyboard.press('End');
      expect((await clock(page)).finished).toBe(true);
      await tid(page, 'reset').press('Enter');

      await tid(page, 'send').focus();
      await page.keyboard.press('Enter');
      expect((await state(page)).phase).toBe('outbound');
      await tid(page, 'reset').press('Enter');
      await tid(page, 'sun-switch').focus();
      await page.keyboard.press('Space');
      await expect(tid(page, 'sun-switch')).not.toBeChecked();
      await tid(page, 'preset-nearest').press('Enter');
      expect((await state(page)).preset).toBe('nearest');
      await tid(page, 'preset-farthest').press('Space');
      expect((await state(page)).preset).toBe('farthest');
    });

    test('scrub moves by whole days and shows the date', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, at(2003, 8, 27));
      await expect(value(page, 'date')).toHaveText(`27.\u00a0${SK['date.month.8']}\u00a02003`);
      await expect(tid(page, 'scrub-readout')).toContainText(SK['date.month.8']);
      await expect(tid(page, 'scrub')).toHaveAttribute('step', String(DAY));
    });

    test('send: the time scale switches visibly and returns afterwards', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'scale-orbital')).toHaveAttribute('data-active', 'true');
      await expect(tid(page, 'scale-orbital')).toContainText(SK['sim001.timescale.active']);
      await expect(tid(page, 'scale-signal')).not.toContainText(SK['sim001.timescale.active']);
      await scrubTo(page, at(2019, 5, 1));
      await tid(page, 'send').click();
      await expect(tid(page, 'scale-signal')).toHaveAttribute('data-active', 'true');
      await expect(tid(page, 'scale-signal')).toContainText(SK['sim001.timescale.active']);
      await expect(tid(page, 'send')).toBeDisabled();
      await expect(value(page, 'status')).toHaveText(SK['sim001.status.outbound']);
      await waitForPhase(page, 'inbound');
      await expect(value(page, 'status')).toHaveText(SK['sim001.status.inbound']);
      await waitForPhase(page, 'received');
      await expect(value(page, 'status')).toHaveText(SK['sim001.status.received']);
      await expect(tid(page, 'scale-orbital')).toHaveAttribute('data-active', 'true');
      await expect(tid(page, 'send')).toBeEnabled();
      expect((await clock(page)).state).toBe('stopped');
    });

    test('the delay shown is the light time that moves the signal', async ({ page }) => {
      await openSim(page);
      await holdSignalAt(page, 0.4);
      const s = await state(page);
      const c = await clock(page);
      expect((c.time - s.signal.departure) / s.signal.progress).toBeCloseTo(s.oneWay, 4);
      expect(s.signal.arrival - s.signal.departure).toBeCloseTo(s.oneWay, 4);
      await expect(value(page, 'oneWay')).toHaveText((s.oneWay / 60).toFixed(1));
      expect(await signalPixels(page)).toBeGreaterThan(5);
    });

    test('presets seek to the nearest and farthest instants of the model', async ({ page }) => {
      await openSim(page);
      await tid(page, 'preset-nearest').click();
      await expect(value(page, 'distance')).toHaveText('55.8');
      await expect(value(page, 'date')).toHaveText(`27.\u00a0${SK['date.month.8']}\u00a02003`);
      await expect(tid(page, 'preset-nearest')).toHaveAttribute('aria-pressed', 'true');
      await tid(page, 'preset-farthest').click();
      await expect(value(page, 'distance')).toHaveText('400.2');
      await expect(value(page, 'date')).toHaveText(`28.\u00a0${SK['date.month.8']}\u00a02019`);
      await expect(tid(page, 'preset-nearest')).toHaveAttribute('aria-pressed', 'false');
      await expect(value(page, 'status')).toHaveText(SK['sim001.status.disrupted']);
      await expect(tid(page, 'send')).toBeDisabled();
      await tid(page, 'sun-switch').click();
      await expect(tid(page, 'send')).toBeEnabled();
    });

    for (const [name, time] of [
      ['blocked', BLOCKED],
      ['disrupted', DISRUPTED],
    ]) {
      test(`${name} date: send is unavailable, the status and note say why`, async ({ page }) => {
        await openSim(page);
        await scrubTo(page, time);
        await expect(tid(page, 'send')).toBeDisabled();
        await expect(value(page, 'status')).toHaveText(SK[`sim001.status.${name}`]);
        await expect(tid(page, 'link-note')).toHaveText(SK['sim001.note.switchOff']);
        expect(await signalPixels(page)).toBe(0);
      });

      test(`${name} date with Sun effects off: idealised, send works, values unchanged`, async ({
        page,
      }) => {
        await openSim(page);
        await scrubTo(page, time);
        const before = await page.locator('[data-region="panel"] .value').allTextContents();
        await tid(page, 'sun-switch').click();
        await expect(value(page, 'status')).toHaveText(SK['sim001.status.ignored']);
        await expect(tid(page, 'link-note')).toHaveText(SK['sim001.note.idealised']);
        const after = await page.locator('[data-region="panel"] .value').allTextContents();
        expect(after.slice(0, 4)).toEqual(before.slice(0, 4));
        await holdSignalAt(page, 0.3);
        expect((await state(page)).phase).toBe('outbound');
        expect(await signalPixels(page)).toBeGreaterThan(5);
        await tid(page, 'reset').click();
        await expect(tid(page, 'sun-switch')).toBeChecked();
      });
    }

    test('a note explains a path that crosses the glow but misses the Sun', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'glow-note')).toHaveText('');
      await scrubTo(page, DISRUPTED);
      await expect(tid(page, 'glow-note')).toHaveText(SK['sim001.note.glow']);
      await scrubTo(page, BLOCKED);
      await expect(tid(page, 'glow-note')).toHaveText('');
    });

    test('end of the window: play and send are unavailable, reset works', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, END);
      await expect(toggle(page)).toBeDisabled();
      await expect(tid(page, 'send')).toBeDisabled();
      await tid(page, 'reset').click();
      await expect(tid(page, 'send')).toBeEnabled();
    });

    test('reset restores every state, control and marker', async ({ page }) => {
      await openSim(page);
      const snapshot = () =>
        page.evaluate(() => ({
          text: document.body.innerText,
          scrub: document.querySelector('[data-testid="scrub"]').value,
          sun: document.querySelector('[data-testid="sun-switch"]').checked,
          pressed: [...document.querySelectorAll('[aria-pressed]')].map((e) =>
            e.getAttribute('aria-pressed'),
          ),
          canvas: document.querySelector('[data-testid="stage"]').toDataURL(),
        }));
      const initial = await snapshot();
      await tid(page, 'preset-farthest').click();
      await tid(page, 'sun-switch').click();
      await tid(page, 'send').click();
      await page.waitForTimeout(300);
      await tid(page, 'reset').click();
      expect(await snapshot()).toEqual(initial);
    });

    test('reduced motion: nothing moves on its own and the signal is stepped', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      await expect(tid(page, 'step')).toBeVisible();
      await expect(tid(page, 'step')).toBeDisabled();
      await tid(page, 'send').click();
      expect((await clock(page)).state).toBe('paused');
      await page.waitForTimeout(300);
      expect((await state(page)).signal.progress).toBe(0);
      await tid(page, 'step').click();
      expect((await state(page)).signal.progress).toBeCloseTo(0.25, 6);
      for (let i = 0; i < 7; i++) await tid(page, 'step').press('Enter');
      expect((await state(page)).phase).toBe('received');
      await expect(tid(page, 'step')).toBeDisabled();
    });
  });
}
