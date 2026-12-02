// On-demand screenshot capture for the owner's direction check (WORKFLOW step 3).
//   CAPTURE=1 npx playwright test
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { SK, openShowcase, setRange, tid } from './helpers.js';
import {
  BLOCKED,
  DISRUPTED,
  END,
  openSim,
  scrubTo,
  holdSignalAt,
  waitForPhase,
  at,
  setSpeed,
} from './sim001-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const WIDTHS = [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
];

for (const { w, h } of WIDTHS) {
  test.describe(`capture at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    async function shot(page, order, state) {
      mkdirSync(DIR, { recursive: true });
      const path = `${DIR}${order}-c1-${state}-${w}.png`;
      await page.screenshot({ path, fullPage: true });
      expect(statSync(path).size).toBeGreaterThan(5000);
    }

    test('the six states', async ({ page }) => {
      await openShowcase(page, { query: '?end=4' });
      await shot(page, '01', 'initial');

      await setRange(tid(page, 'rate-slider'), 1);
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.showcase.clock.time > 1.2);
      await shot(page, '02', 'running');

      await tid(page, 'play-toggle').click();
      await shot(page, '03', 'paused');

      await setRange(tid(page, 'scrub'), 4);
      await shot(page, '04', 'finished');

      await tid(page, 'reset').click();
      await page.evaluate(() => {
        const p = window.showcase.panel;
        p.setValue('time', -999999999999.999);
        p.setValue('rate', -999999999999.9);
        p.setValue('steps', -999999999999);
        p.setValue('magnitude', null);
      });
      const extreme = async () => {
        const text = (row) => page.locator(`[data-row="${row}"] .value`).textContent();
        expect(await text('time')).toBe('\u2212999\u202F999\u202F999\u202F999.999');
        expect(await text('rate')).toBe('\u2212999\u202F999\u202F999\u202F999.9');
        expect(await text('steps')).toBe('\u2212999\u202F999\u202F999\u202F999');
        expect(await text('magnitude')).toBe(SK['panel.noValue']);
      };
      await extreme();
      await shot(page, '05', 'extreme-values');

      // The extreme values of capture 05 stay in place: 05 and 06 show one state.
      // Focus is on Reset from the click above; one Tab moves it to the play button.
      await page.keyboard.press('Tab');
      await expect(tid(page, 'play-toggle')).toBeFocused();
      await extreme(); // a clock notification must not have overwritten the injected values
      await shot(page, '06', 'focus');
    });

    test('SIM-001 states and the landing page', async ({ page }) => {
      mkdirSync(DIR, { recursive: true });
      const snap = async (order, state) => {
        const path = `${DIR}${order}-e11-${state}-${w}.png`;
        await page.screenshot({ path, fullPage: true });
        expect(statSync(path).size).toBeGreaterThan(5000);
      };
      const reset = () => tid(page, 'reset').click();
      await openSim(page);
      await snap('01', 'initial');
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(
        () => window.sim001.clock.time > window.sim001.clock.startTime + 30 * 86400,
      );
      await snap('02', 'orbiting');
      await tid(page, 'play-toggle').click();
      await snap('03', 'paused');
      await reset();
      await scrubTo(page, at(2027, 11, 1));
      await holdSignalAt(page, 0.6);
      await snap('04', 'signal-outbound');
      await page.evaluate(() => {
        const { clock, session } = window.sim001;
        const s = session.getState();
        clock.seek(s.signal.arrival + 0.5 * (s.signal.replyArrival - s.signal.arrival));
      });
      await snap('05', 'reply-inbound');
      await tid(page, 'play-toggle').click();
      await waitForPhase(page, 'received');
      await snap('06', 'reply-received');
      await reset();
      await scrubTo(page, DISRUPTED);
      await snap('07', 'disrupted');
      await scrubTo(page, BLOCKED);
      await snap('08', 'blocked');
      await reset();
      await tid(page, 'preset-nearest').click();
      await snap('09', 'nearest');
      await tid(page, 'preset-farthest').click();
      await snap('10', 'farthest-sun-on');
      await tid(page, 'sun-switch').click();
      await holdSignalAt(page, 0.5);
      await snap('11', 'farthest-sun-off-signal');
      await reset();
      await scrubTo(page, END);
      await snap('12', 'finished');
      await reset();
      await tid(page, 'sun-switch').click();
      await scrubTo(page, DISRUPTED);
      await holdSignalAt(page, 0.5);
      await snap('13', 'sun-off-disrupted');
      await reset();
      await tid(page, 'sun-switch').click();
      await scrubTo(page, BLOCKED);
      await holdSignalAt(page, 0.5);
      await snap('14', 'sun-off-blocked');
      await reset();
      await scrubTo(page, at(2049, 11, 25));
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(() => window.sim001.clock.finished);
      await snap('17', 'end-of-range-reached');
      // The orbital speed control (A27): running at a chosen speed, and moved during a signal.
      await openSim(page);
      await setSpeed(page, 100);
      await tid(page, 'play-toggle').click();
      await page.waitForFunction(
        () => window.sim001.clock.time > window.sim001.clock.startTime + 90 * 86400,
      );
      await tid(page, 'play-toggle').click();
      await snap('18', 'orbit-speed-100');
      await reset();
      await holdSignalAt(page, 0.5);
      await setSpeed(page, 50);
      await snap('19', 'orbit-speed-50-during-signal');
      await openSim(page, { reducedMotion: true });
      await tid(page, 'send').click();
      await tid(page, 'step').click();
      await snap('15', 'reduced-motion-step');
      await page.goto('/site/index.html');
      await expect(page.locator('h1')).toBeVisible();
      await page.screenshot({ path: `${DIR}16-e11-landing-${w}.png`, fullPage: true });
    });
  });
}
