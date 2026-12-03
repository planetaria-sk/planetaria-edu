import { test, expect } from '@playwright/test';
import { openSim, CLEAR, DISRUPTED } from './sim001-helpers.js';

// PL-5.2: the same parameters and frame number give the same state and the same picture.
const FRAMES = [
  [{ time: CLEAR, sunEffects: true, send: true }, 37],
  [{ time: CLEAR, sunEffects: true }, 200],
  [{ time: DISRUPTED, sunEffects: false, send: true }, 61],
  // A chosen orbital speed is one of the parameters (A27).
  [{ time: CLEAR, sunEffects: true, orbitalDays: 100 }, 200],
];

test('two independent runs give identical frames', async ({ browser, baseURL }) => {
  const runs = [];
  for (let run = 0; run < 2; run++) {
    const context = await browser.newContext({ baseURL, viewport: { width: 1024, height: 768 } });
    const page = await context.newPage();
    await openSim(page);
    if (run === 1) {
      // A different history before rendering must not matter.
      await page.evaluate(() => window.sim001.clock.play());
      await page.waitForTimeout(200);
      await page.evaluate(() => window.sim001.session.reset());
      // Nor must the speed the live page happens to be set to.
      await page.evaluate(() => window.sim001.session.setOrbitalSpeed(20));
    }
    const frames = [];
    for (const [parameters, n] of FRAMES) {
      frames.push(
        await page.evaluate(
          ([p, frame]) => ({
            state: window.sim001.renderFrame(p, frame, 60),
            image: document.querySelector('[data-testid="stage"]').toDataURL(),
          }),
          [parameters, n],
        ),
      );
    }
    runs.push(frames);
    await context.close();
  }
  expect(runs[1]).toEqual(runs[0]);
  expect(new Set(runs[0].map((f) => f.image)).size).toBe(FRAMES.length);
  expect(runs[0][0].state.phase).toBe('outbound');
  expect(runs[0].map((f) => f.state.orbitalDays)).toEqual([10, 10, 10, 100]);
  expect(runs[0][3].state.time).toBe(CLEAR + (200 / 60) * 100 * 86400);
});
