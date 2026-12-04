import { test, expect } from '@playwright/test';
import { tid } from './helpers.js';
import { DAY, PERIOD, openSim, scrubTo, setEccentricity, value } from './sim003-helpers.js';

// PL-5.2: frame n is the same whatever happened before.
test('frames are identical from run to run, picture, comparison and values', async ({
  browser,
  baseURL,
}) => {
  const parameters = { eccentricity: 0.6, intervalDays: 45, daysPerSecond: 40, compareAt: 8 };
  const runs = [];
  for (let run = 0; run < 2; run++) {
    const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await openSim(page);
    if (run === 1) {
      await setEccentricity(page, 0.1);
      await scrubTo(page, 300 * DAY);
      await tid(page, 'play-toggle').click();
    }
    const frames = [];
    // Both sectors are swept at 7.4 s; the comparison is asked for at 8 s and ends at 9.5 s.
    for (const n of [0, 130, 460, 525, 600]) {
      const state = await page.evaluate(
        ([p, frame]) => window.sim003.renderFrame(p, frame, 60),
        [parameters, n],
      );
      frames.push({
        state,
        stage: await tid(page, 'stage').evaluate((c) => c.toDataURL()),
        comparison: await tid(page, 'comparison-canvas').evaluate((c) => c.toDataURL()),
        ratio: await value(page, 'ratio').innerText(),
        eccentricity: await tid(page, 'eccentricity').inputValue(),
      });
    }
    runs.push(frames);
    await context.close();
  }
  expect(runs[1]).toEqual(runs[0]);
  const [first, , before, midway, last] = runs[0];
  expect(last.state.time).toBeCloseTo(PERIOD, 0);
  expect(last.ratio).toBe('1.000');
  expect(first.eccentricity).toBe('0.6');
  expect(before.state.comparison).toMatchObject({ available: true, requested: false });
  expect(midway.state.comparison.progress).toBeCloseTo(0.5, 12);
  expect(last.state.comparison.progress).toBe(1);
  expect(midway.comparison).not.toBe(before.comparison);
  expect(last.comparison).not.toBe(midway.comparison);
  expect(last.stage).not.toBe(first.stage);
  expect(last.comparison).not.toBe(first.comparison);
});
