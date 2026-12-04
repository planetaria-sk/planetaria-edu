// On-demand screenshots of SIM-003 for the owner's direction check (WORKFLOW step 3).
//   CAPTURE=1 npx playwright test sim003-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import { tid } from './helpers.js';
import {
  DAY,
  PERIOD,
  A_END,
  compare,
  openSim,
  scrubTo,
  setEccentricity,
  setInterval,
  waitForTime,
} from './sim003-helpers.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const WIDTHS = [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
];

function shooter(page, width) {
  mkdirSync(DIR, { recursive: true });
  return async (order, state) => {
    const path = `${DIR}${order}-e14-${state}-${width}.png`;
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path, fullPage: true });
    expect(statSync(path).size).toBeGreaterThan(5000);
  };
}

for (const { w, h } of WIDTHS) {
  test.describe(`capture SIM-003 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('every state a learner meets', async ({ page }) => {
      const snap = shooter(page, w);
      const toggle = tid(page, 'play-toggle');
      const reset = () => tid(page, 'reset').click();
      await openSim(page);
      await snap('01', 'ready');
      await toggle.click();
      await waitForTime(page, 20 * DAY);
      await snap('02', 'running-outside');
      await toggle.click();
      await snap('03', 'paused-outside');
      await scrubTo(page, PERIOD / 4);
      await snap('04', 'sweeping-a');
      await scrubTo(page, A_END() + 40 * DAY);
      await snap('05', 'between');
      await scrubTo(page, (3 * PERIOD) / 4);
      await snap('06', 'sweeping-b');
      await scrubTo(page, PERIOD);
      await snap('07', 'compare-button');
      // Half way through the transformation, as a frame, so that the picture is the same each time.
      await page.evaluate(
        (time) => window.sim003.renderFrame({ time, compareAt: 0 }, 45, 60),
        PERIOD,
      );
      await snap('08', 'transforming');
      await scrubTo(page, PERIOD - DAY);
      await compare(page);
      await scrubTo(page, PERIOD);
      await snap('09', 'compared');
      await tid(page, 'labels-switch').click();
      await snap('10', 'labels-off');
      await reset();
      for (const [order, e] of [
        ['11', 0],
        ['12', 0.8],
      ]) {
        await setEccentricity(page, e);
        await scrubTo(page, PERIOD);
        await compare(page);
        await snap(order, `eccentricity-${e * 100}`);
      }
      for (const [order, days] of [
        ['13', 15],
        ['14', 90],
      ]) {
        await reset();
        await setInterval(page, days);
        await scrubTo(page, PERIOD);
        await compare(page);
        await snap(order, `interval-${days}d`);
      }
    });

    // Amendment A27: the worst overlaps of two labels found by a search over eccentricity 0 to
    // 0.80, three intervals and a thousand moments of the period, on the stages of these widths.
    test('labels passing over one another', async ({ page }) => {
      const snap = shooter(page, w);
      await openSim(page);
      for (const [order, state, e, days, time] of [
        ['18', 'overlap-sun-planet', 0.8, 15, PERIOD / 4],
        ['19', 'overlap-planet-letter', w === 390 ? 0.7 : 0.79, w === 390 ? 90 : 60, null],
      ]) {
        await setEccentricity(page, e);
        await setInterval(page, days);
        await scrubTo(page, time ?? (w === 390 ? 0.284 : 0.271) * PERIOD);
        await snap(order, state);
      }
    });

    test('reduced motion', async ({ page }) => {
      const snap = shooter(page, w);
      await openSim(page, { reducedMotion: true });
      await snap('15', 'reduced-motion-ready');
      for (let i = 0; i < 6; i++) await tid(page, 'step').click();
      await snap('16', 'reduced-motion-compare-button');
      await compare(page);
      await snap('17', 'reduced-motion-compared');
    });
  });
}
