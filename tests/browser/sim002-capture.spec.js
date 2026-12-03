// On-demand screenshots of SIM-002 for the owner's direction check (WORKFLOW step 3).
//   CAPTURE=1 npx playwright test sim002-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
//
// No flight of the page comes within 2 deg of the Sun, so there is no disrupted or blocked
// capture (amendment A3).
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { tid } from './helpers.js';
import {
  DAY,
  INSIDE,
  LAST,
  NONE,
  END,
  openSim,
  scrubTo,
  setSpeed,
  holdFlightAt,
  waitForPhase,
  at,
} from './sim002-helpers.js';
import { openSim as openSim001, holdSignalAt } from './sim001-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const WIDTHS = [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
];

function shooter(page, width) {
  mkdirSync(DIR, { recursive: true });
  return async (order, state) => {
    const path = `${DIR}${order}-e12-${state}-${width}.png`;
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path, fullPage: true });
    expect(statSync(path).size).toBeGreaterThan(5000);
  };
}

for (const { w, h } of WIDTHS) {
  test.describe(`capture SIM-002 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('every state a learner meets', async ({ page }) => {
      const snap = shooter(page, w);
      const toggle = tid(page, 'play-toggle');
      const reset = () => tid(page, 'reset').click();
      await openSim(page);
      await snap('01', 'initial');
      await toggle.click();
      await page.waitForFunction(
        () => window.sim002.clock.time > window.sim002.clock.startTime + 25 * 86400,
      );
      await snap('02', 'orbiting-outside-window');
      await toggle.click();
      await snap('03', 'paused-outside-window');
      await reset();
      await tid(page, 'launch').click();
      await page.waitForFunction(
        () => window.sim002.clock.time > window.sim002.clock.startTime + 45 * 86400,
      );
      await toggle.click();
      await snap('04', 'waiting-paused');
      await toggle.click();
      await snap('05', 'waiting');
      await waitForPhase(page, 'departing');
      await toggle.click();
      await snap('07', 'departing');
      await reset();
      await scrubTo(page, INSIDE);
      await snap('06', 'inside-window');
      await toggle.click();
      await page.waitForFunction((from) => window.sim002.clock.time > from, INSIDE + 10 * DAY);
      await snap('06', 'orbiting-inside-window');
      await toggle.click();
      await snap('06', 'paused-inside-window');
      await reset();
      await scrubTo(page, INSIDE);
      await holdFlightAt(page, 100);
      await snap('09', 'in-flight-paused');
      await toggle.click();
      await snap('08', 'in-flight');
      await holdFlightAt(page, 250);
      await snap('10', 'in-flight-late');
      await reset();
      await scrubTo(page, INSIDE);
      await setSpeed(page, 100);
      await tid(page, 'launch').click();
      await waitForPhase(page, 'arrived');
      await snap('11', 'arrived');
      await reset();
      await holdFlightAt(page, 120, at(2037, 8, 20));
      await snap('12', 'in-flight-long-2037');
      await holdFlightAt(page, 150, LAST);
      await snap('13', 'in-flight-last-window');
      await reset();
      await scrubTo(page, NONE);
      await snap('14', 'no-further-window');
      await scrubTo(page, END);
      await snap('15', 'end-of-range');
      await openSim(page, { reducedMotion: true });
      await tid(page, 'launch').click();
      await tid(page, 'step').click();
      await snap('16', 'reduced-motion-waiting-step');
      for (let i = 0; i < 5; i++) await tid(page, 'step').click();
      await snap('17', 'reduced-motion-flight-step');
      // The ship half way through a wait that starts the day after a window closes.
      await openSim(page);
      await scrubTo(page, at(2018, 6, 24));
      await tid(page, 'launch').click();
      await page.waitForFunction((t) => window.sim002.clock.time > t, at(2018, 6, 24) + 300 * DAY);
      await toggle.click();
      await snap('18', 'longest-wait');
      // A18: the labels switched off.
      await openSim(page);
      await holdFlightAt(page, 100);
      await tid(page, 'labels-switch').click();
      await snap('26', 'labels-off');
      // A19: Earth, Mars and the ship crowded together, where the ship's label moves.
      await openSim(page);
      await holdFlightAt(page, 75, at(2005, 8, 8));
      await snap('27', 'crowded-labels');
      await expect(tid(page, 'label-ship')).toBeVisible();
      await reset();
      await holdFlightAt(page, 320, at(2005, 9, 13));
      await expect(tid(page, 'label-ship')).toBeVisible();
      await snap('28', 'crowded-labels-at-the-edge');
      // SIM-001 with its labels on and off (its other captures come from capture.spec.js).
      await openSim001(page);
      await holdSignalAt(page, 0.5);
      await snap('29', 'sim001-labels-on');
      await tid(page, 'labels-switch').click();
      await snap('30', 'sim001-labels-off');
      await page.goto('/site/index.html');
      await expect(page.locator('h1')).toBeVisible();
      await page.screenshot({ path: `${DIR}19-e12-landing-${w}.png`, fullPage: true });
    });
  });
}

// The wide layout at the smaller supported size: what is on screen, and the whole page.
test.describe('capture SIM-002 at 1024', () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test('the module and the explanation under it', async ({ page }) => {
    const snap = shooter(page, 1024);
    await openSim(page);
    await holdFlightAt(page, 100);
    await page.screenshot({ path: `${DIR}24-e12-module-on-screen-1024.png` });
    await snap('25', 'whole-page');
  });
});
