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
  SPEEDS,
  setSpeed,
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
        'speed',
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

    test('reduced motion: the step button is in the keyboard order, after send', async ({
      page,
    }) => {
      await openSim(page, { reducedMotion: true });
      // Send and step are never enabled together, so "after send" is shown by their place:
      // step follows send in the document and in the row, and nothing overrides that order.
      const placed = await page.evaluate(() => {
        const byId = (id) => document.querySelector(`[data-testid="${id}"]`);
        const send = byId('send');
        const step = byId('step');
        return {
          follows: Boolean(send.compareDocumentPosition(step) & Node.DOCUMENT_POSITION_FOLLOWING),
          rightOfSend: step.getBoundingClientRect().left >= send.getBoundingClientRect().right,
          tabIndex: [send.tabIndex, step.tabIndex],
        };
      });
      expect(placed).toEqual({ follows: true, rightOfSend: true, tabIndex: [0, 0] });
      // Idle: send takes the place in the order and the disabled step is passed over.
      await tid(page, 'scrub').focus();
      await page.keyboard.press('Tab');
      await expect(tid(page, 'send')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(tid(page, 'sun-switch')).toBeFocused();
      // While a signal travels: step takes it.
      await tid(page, 'send').click();
      await tid(page, 'scrub').focus();
      await page.keyboard.press('Tab');
      await expect(tid(page, 'step')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(tid(page, 'sun-switch')).toBeFocused();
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

    test('the glow note appears only while a signal leg is drawn across the glow', async ({
      page,
    }) => {
      await openSim(page);
      const note = tid(page, 'glow-note');
      // Idle, even where the line of sight would cross the glow: no line, no note.
      for (const time of [CLEAR, DISRUPTED, BLOCKED]) {
        await scrubTo(page, time);
        await expect(note).toHaveText('');
      }
      // A signal clear of the glow.
      await scrubTo(page, CLEAR);
      await holdSignalAt(page, 0.5);
      await expect(note).toHaveText('');
      // Sun effects on, about 3.3 deg from the Sun: sendable, and across the glow.
      await scrubTo(page, at(2019, 8, 24));
      await holdSignalAt(page, 0.5);
      expect((await state(page)).phase).toBe('outbound');
      await expect(note).toHaveText(SK['sim001.note.glow']);
      // The reply leg of the same signal crosses it too.
      await page.evaluate(() => {
        const { clock: c, session } = window.sim001;
        const s = session.getState().signal;
        c.seek((s.arrival + s.replyArrival) / 2);
      });
      expect((await state(page)).phase).toBe('inbound');
      await expect(note).toHaveText(SK['sim001.note.glow']);
      // The idealised case, through the true disc.
      await scrubTo(page, BLOCKED);
      await tid(page, 'sun-switch').click();
      await holdSignalAt(page, 0.5);
      await expect(note).toHaveText(SK['sim001.note.glow']);
      await tid(page, 'reset').click();
      await expect(note).toHaveText('');
    });

    test('switching Sun effects on cancels a signal that could not be sent', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, DISRUPTED);
      await tid(page, 'sun-switch').click();
      await holdSignalAt(page, 0.3);
      await tid(page, 'sun-switch').click();
      expect((await state(page)).phase).toBe('idle');
      await expect(value(page, 'status')).toHaveText(SK['sim001.status.disrupted']);
      expect(await signalPixels(page)).toBe(0);
    });

    test('end of the window: the status says so, play and send are unavailable', async ({
      page,
    }) => {
      await openSim(page);
      await scrubTo(page, END);
      await expect(value(page, 'status')).toHaveText(SK['sim001.status.ended']);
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
      // Before anything is pressed: stopped, and still stopped a moment later.
      const loaded = await clock(page);
      expect(loaded).toMatchObject({ time: CLEAR, state: 'stopped' });
      await page.waitForTimeout(300);
      expect(await clock(page)).toEqual(loaded);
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

  test.describe(`SIM-001 orbital speed at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    const shows = async (page, days) => {
      const unit = SK['units.dayPerSecond'];
      await expect(tid(page, 'speed-readout')).toHaveText(`${days}\u00a0${unit}`);
      await expect(tid(page, 'speed')).toHaveAttribute('aria-valuetext', `${days} ${unit}`);
      await expect(tid(page, 'scale-orbital').locator('.timescale-text')).toHaveText(
        SK['sim001.timescale.orbital'].replace('{days}', String(days)),
      );
    };

    test('a labelled slider, 10 d/s at first, beside the playback buttons', async ({ page }) => {
      await openSim(page);
      await expect(page.locator('label[for="speed"]')).toHaveText(SK['sim001.speed']);
      await shows(page, 10);
      expect((await clock(page)).rate).toBe(10 * DAY);
      const r = await page.evaluate(() => {
        const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
        return {
          speed: rect('[data-region="speed"]').toJSON(),
          buttons: rect('.playback-buttons').toJSON(),
          scrub: rect('[data-testid="scrub"]').toJSON(),
        };
      });
      expect(r.speed.bottom).toBeLessThanOrEqual(r.scrub.top);
      if (vp.width >= 768) {
        expect(r.speed.left).toBeGreaterThanOrEqual(r.buttons.right);
        expect(r.speed.top).toBeLessThan(r.buttons.bottom);
      } else {
        expect(r.speed.top).toBeGreaterThanOrEqual(r.buttons.bottom);
      }
    });

    test('the keyboard steps through every speed, and each is stated', async ({ page }) => {
      await openSim(page);
      await tid(page, 'speed').focus();
      await page.keyboard.press('Home');
      for (const [i, days] of SPEEDS.entries()) {
        if (i > 0) await page.keyboard.press('ArrowRight');
        await shows(page, days);
        expect((await clock(page)).rate).toBe(days * DAY);
      }
      await page.keyboard.press('ArrowRight');
      await shows(page, 100);
      await page.keyboard.press('ArrowLeft');
      await shows(page, 50);
      await page.keyboard.press('End');
      await shows(page, 100);
      await page.keyboard.press('Home');
      await shows(page, 10);
    });

    test('dragging with the mouse reaches both ends', async ({ page }) => {
      await openSim(page);
      const slider = tid(page, 'speed');
      await slider.scrollIntoViewIfNeeded();
      const box = await slider.boundingBox();
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width * 0.6, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width + 20, y, { steps: 5 });
      await shows(page, 100);
      await page.mouse.move(box.x - 20, y, { steps: 5 });
      await page.mouse.up();
      await shows(page, 10);
    });

    test('running orbits move at the chosen speed', async ({ page }) => {
      await openSim(page);
      await setSpeed(page, 100);
      await toggle(page).click();
      // Simulated time per second of frame time, each frame capped as the frame driver caps
      // it, so that a slow machine does not change the answer.
      const days = await page.evaluate(
        () =>
          new Promise((resolve) => {
            const c = window.sim001.clock;
            let first = null;
            let last = null;
            let seconds = 0;
            let frames = 0;
            const frame = (stamp) => {
              if (first === null) first = c.time;
              else seconds += Math.min((stamp - last) / 1000, 0.1);
              last = stamp;
              if (++frames <= 40) requestAnimationFrame(frame);
              else resolve((c.time - first) / seconds / 86400);
            };
            requestAnimationFrame(frame);
          }),
      );
      expect(days).toBeGreaterThan(90);
      expect(days).toBeLessThan(110);
    });

    test('changing the speed at a fixed date leaves the panel unchanged', async ({ page }) => {
      await openSim(page);
      const panel = () => page.locator('[data-region="panel"] .value').allTextContents();
      for (const time of [CLEAR, DISRUPTED, BLOCKED]) {
        await scrubTo(page, time);
        const before = await panel();
        for (const days of SPEEDS) {
          await setSpeed(page, days);
          expect(await panel()).toEqual(before);
          expect((await clock(page)).time).toBe(time);
        }
      }
    });

    test('moved while a signal travels, it takes effect on the orbital scale', async ({ page }) => {
      await openSim(page);
      await holdSignalAt(page, 0.3);
      const signal = (await clock(page)).rate;
      // A real key press: a slider disabled during the signal would not take it.
      await expect(tid(page, 'speed')).toBeEnabled();
      await tid(page, 'speed').focus();
      await page.keyboard.press('End');
      await shows(page, 100);
      expect((await clock(page)).rate).toBe(signal);
      await expect(tid(page, 'scale-signal')).toHaveAttribute('data-active', 'true');
      await expect(tid(page, 'scale-orbital')).toHaveAttribute('data-active', 'false');
      await toggle(page).click();
      await waitForPhase(page, 'received');
      expect((await clock(page)).rate).toBe(100 * DAY);
      await expect(tid(page, 'scale-orbital')).toHaveAttribute('data-active', 'true');
    });

    test('presets and scrubbing keep the speed; reset returns it to 10', async ({ page }) => {
      await openSim(page);
      await setSpeed(page, 20);
      await tid(page, 'preset-nearest').click();
      await shows(page, 20);
      await tid(page, 'preset-farthest').click();
      await scrubTo(page, at(2031, 3, 3));
      await shows(page, 20);
      expect((await clock(page)).rate).toBe(20 * DAY);
      await tid(page, 'reset').click();
      await shows(page, 10);
      expect((await clock(page)).rate).toBe(10 * DAY);
      await expect(tid(page, 'speed')).toHaveValue('0');
    });

    // A32: at the fastest step, frame by frame, as the page shows it.
    const framesAt100 = (page, from, frames) =>
      page.evaluate(
        ([time, count]) => {
          const { clock: c, session } = window.sim001;
          const text = (row) => document.querySelector(`[data-row="${row}"] .value`).textContent;
          session.scrub(time);
          session.setOrbitalSpeed(100);
          c.play();
          const seen = [];
          for (let i = 0; i < count && !c.finished; i++) {
            c.advance(1 / 60);
            seen.push({
              status: text('status'),
              date: text('date'),
              canSend: !document.querySelector('[data-testid="send"]').disabled,
            });
          }
          return { seen, time: c.time, finished: c.finished };
        },
        [from, frames],
      );

    test('at 100 d/s disrupted and blocked appear as the date passes through them', async ({
      page,
    }) => {
      await openSim(page);
      const { seen } = await framesAt100(page, at(2023, 11, 1), 24);
      const order = seen.map((f) => f.status).filter((v, i, all) => v !== all[i - 1]);
      expect(order).toEqual(
        ['ready', 'disrupted', 'blocked', 'disrupted', 'ready'].map(
          (n) => SK[`sim001.status.${n}`],
        ),
      );
      for (const f of seen) expect(f.canSend).toBe(f.status === SK['sim001.status.ready']);
      expect(new Set(seen.map((f) => f.date)).size).toBe(seen.length);
    });

    test('scrubbing to 1 November 2038 shows the blocking and refuses sending', async ({
      page,
    }) => {
      await openSim(page);
      await scrubTo(page, at(2038, 11, 1));
      await expect(value(page, 'date')).toHaveText(`1.\u00a0${SK['date.month.11']}\u00a02038`);
      await expect(value(page, 'status')).toHaveText(SK['sim001.status.blocked']);
      await expect(tid(page, 'send')).toBeDisabled();
    });

    test('a reply held at the end of the window gives way to the end-of-range status', async ({
      page,
    }) => {
      await openSim(page);
      await scrubTo(page, at(2049, 9, 23));
      await setSpeed(page, 100);
      await toggle(page).click();
      await tid(page, 'send').click();
      await waitForPhase(page, 'received');
      const arrived = Date.now();
      await expect(value(page, 'status')).toHaveText(SK['sim001.status.ended'], { timeout: 8000 });
      expect(Date.now() - arrived).toBeGreaterThan(1500);
      expect(await clock(page)).toMatchObject({ time: END, finished: true });
    });

    test('reduced motion at the window end: the reply stays until the next action', async ({
      page,
    }) => {
      await openSim(page, { reducedMotion: true });
      await page.evaluate((time) => window.sim001.session.scrub(time), END - 300);
      await tid(page, 'send').click();
      for (let i = 0; i < 8; i++) await tid(page, 'step').click();
      await expect(value(page, 'status')).toHaveText(SK['sim001.status.received']);
      await page.waitForTimeout(2600);
      await expect(value(page, 'status')).toHaveText(SK['sim001.status.received']);
      await tid(page, 'sun-switch').click();
      await expect(value(page, 'status')).toHaveText(SK['sim001.status.ended']);
    });

    test('at 100 d/s the orbits finish exactly at the end of the date window', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, at(2049, 10, 3));
      await setSpeed(page, 100);
      await toggle(page).click();
      await page.waitForFunction(() => window.sim001.clock.finished);
      expect((await clock(page)).time).toBe(END);
      await expect(value(page, 'date')).toHaveText(`1.\u00a0${SK['date.month.1']}\u00a02050`);
      await expect(value(page, 'status')).toHaveText(SK['sim001.status.ended']);
    });
  });
}
