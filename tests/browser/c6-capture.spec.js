// On-demand screenshots of chore c6 for the owner's direction check (WORKFLOW step 3): every
// published simulation when ready and at the worst overlap of its labels, and the departure and
// arrival of SIM-002.
//   CAPTURE=1 npx playwright test c6-capture
// Excluded from the normal run by playwright.config.js. Output is gitignored.
//
// "Worst" is searched for here: the moment at which the labels shown cover the most of one
// another, summed over all pairs, within the ranges each search names. Where no two labels ever
// meet, it is the moment at which two of them come nearest.
import { test, expect } from '@playwright/test';
import { mkdirSync, statSync } from 'node:fs';
import * as sim001 from './sim001-helpers.js';
import * as sim002 from './sim002-helpers.js';
import * as sim003 from './sim003-helpers.js';
import * as sim006 from './sim006-helpers.js';
import * as sim010 from './sim010-helpers.js';
import * as sim015 from './sim015-helpers.js';
import { LAUNCH_WINDOWS } from '../../site/lib/physics/launch-window-table.js';

const DIR = new URL('./screenshots/', import.meta.url).pathname;
const WIDTHS = [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
];

function shooter(page, width) {
  mkdirSync(DIR, { recursive: true });
  return async (order, state) => {
    const path = `${DIR}${order}-c6-${state}-${width}.png`;
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path, fullPage: true });
    expect(statSync(path).size).toBeGreaterThan(5000);
  };
}

/**
 * Gives the page `window.covered()`: the area, px², that the labels shown cover of one another,
 * and the pairs that do.
 */
const installMeasure = (page) =>
  page.evaluate(() => {
    window.covered = () => {
      const shown = [...document.querySelectorAll('.body-label')]
        .filter((e) => e.checkVisibility({ visibilityProperty: true }))
        .map((e) => [e.dataset.testid ?? e.textContent, e.getBoundingClientRect()]);
      let area = 0;
      let gap = Infinity;
      const pairs = [];
      for (const [i, [a, p]] of shown.entries()) {
        for (const [b, q] of shown.slice(i + 1)) {
          const x = Math.min(p.right, q.right) - Math.max(p.left, q.left);
          const y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
          gap = Math.min(gap, Math.hypot(Math.max(-x, 0), Math.max(-y, 0)));
          if (x > 0 && y > 0) {
            area += x * y;
            pairs.push(`${a} + ${b}`);
          }
        }
      }
      area = Math.round(area);
      return { area, gap, pairs, score: area > 0 ? area : -gap };
    };
  });

/** What the search found goes to the console, so that the report can name it. */
const found = (name, width, worst) => {
  const what = worst.pairs.join(', ') || `no overlap, nearest ${worst.gap.toFixed(1)} px apart`;
  console.log(`${name} at ${width}: ${worst.area} px² ${what}`);
};

for (const { w, h } of WIDTHS) {
  test.describe(`capture c6 at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });

    test('SIM-001 ready', async ({ page }) => {
      await sim001.openSim(page);
      await shooter(page, w)('01', 'sim001-ready');
    });

    test('SIM-001', async ({ page }) => {
      test.slow();
      const snap = shooter(page, w);
      await sim001.openSim(page);
      await installMeasure(page);
      // Every second day from 2000 to 2049.
      const worst = await page.evaluate(
        ([from, to]) => {
          let best = { score: -Infinity };
          for (let time = from; time <= to; time += 2 * 86400) {
            window.sim001.session.scrub(time);
            const now = window.covered();
            if (now.score > best.score) best = { ...now, time };
          }
          window.sim001.session.scrub(best.time);
          return best;
        },
        [sim001.at(2000, 1, 1), sim001.at(2049, 12, 31)],
      );
      found('SIM-001', w, worst);
      await snap('02', 'sim001-worst-overlap');
    });

    test('SIM-002 ready', async ({ page }) => {
      await sim002.openSim(page);
      await shooter(page, w)('03', 'sim002-ready');
    });

    test('SIM-002', async ({ page }) => {
      test.slow();
      const snap = shooter(page, w);
      await sim002.openSim(page);
      await sim002.holdFlightAt(page, 0, sim002.OPENS);
      await snap('04', 'sim002-departure');
      const total = await page.evaluate(() => window.sim002.session.getState().total);
      await sim002.scrubTo(page, sim002.OPENS + total);
      await snap('05', 'sim002-arrival');
      await installMeasure(page);
      // The first, middle and last day of every window, every second day of each flight.
      const worst = await page.evaluate((windows) => {
        const { clock, session } = window.sim002;
        const fly = (departure) => {
          session.reset();
          session.scrub(departure);
          session.launch();
          clock.pause();
          return session.getState();
        };
        let best = { score: -Infinity };
        for (const { opens, closes } of windows) {
          for (const departure of [opens, (opens + closes) / 2, closes]) {
            const { time, total } = fly(departure);
            for (let after = 0; after <= total; after += 2 * 86400) {
              session.scrub(time + after);
              const now = window.covered();
              if (now.score > best.score) best = { ...now, departure, time: time + after };
            }
          }
        }
        fly(best.departure);
        session.scrub(best.time);
        return best;
      }, LAUNCH_WINDOWS);
      found('SIM-002', w, worst);
      await snap('06', 'sim002-worst-overlap');
    });

    test('SIM-003', async ({ page }) => {
      test.slow();
      const snap = shooter(page, w);
      await sim003.openSim(page);
      await snap('07', 'sim003-ready');
      await installMeasure(page);
      // Eccentricity 0 to 0.80 in steps of 0.02, three intervals, 100 moments of the period.
      const worst = await page.evaluate((period) => {
        const { session } = window.sim003;
        const set = ({ e, days, time }) => {
          session.setEccentricity(e);
          session.setIntervalDays(days);
          session.scrub(time);
        };
        let best = { score: -Infinity };
        for (let k = 0; k <= 40; k++) {
          for (const days of [15, 60, 90]) {
            for (let n = 0; n < 100; n++) {
              const at = { e: k / 50, days, time: (n * period) / 100 };
              set(at);
              const now = window.covered();
              if (now.score > best.score) best = { ...now, at };
            }
          }
        }
        set(best.at);
        return best;
      }, sim003.PERIOD);
      found(`SIM-003 ${JSON.stringify(worst.at)}`, w, worst);
      await snap('08', 'sim003-worst-overlap');
    });

    test('SIM-006', async ({ page }) => {
      const snap = shooter(page, w);
      await sim006.openSim(page);
      await snap('09', 'sim006-ready');
      await installMeasure(page);
      const worst = await page.evaluate(() => {
        let best = { score: -Infinity };
        // From the end backwards, so that with no overlap at all the end is shown.
        for (let k = 200; k >= 0; k--) {
          window.sim006.renderFrame({ progress: k / 200 }, 0, 60);
          const now = window.covered();
          if (now.score > best.score) best = { ...now, progress: k / 200 };
        }
        return best;
      });
      // Through the clock, so that the controls show the same moment as the picture.
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
      await sim006.holdAt(page, worst.progress);
      found(`SIM-006 progress ${worst.progress}`, w, worst);
      await snap('10', 'sim006-worst-overlap');
    });

    test('SIM-010', async ({ page }) => {
      test.slow();
      const snap = shooter(page, w);
      await sim010.openSim(page);
      await snap('11', 'sim010-ready');
      await installMeasure(page);
      // Every opposition of the list, every second day of its 200.
      const worst = await page.evaluate((day) => {
        const count = document.querySelector('[data-testid="opposition"]').options.length;
        let best = { score: -Infinity };
        for (let index = 0; index < count; index++) {
          for (let d = 0; d <= 200; d += 2) {
            window.sim010.renderFrame({ index, offset: d * day }, 0, 60);
            const now = window.covered();
            if (now.score > best.score) best = { ...now, index, d };
          }
        }
        return best;
      }, sim010.DAY);
      // Through the controls, so that they show the same moment as the pictures.
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
      await page.locator('[data-testid="opposition"]').selectOption({ index: worst.index });
      await sim010.scrubTo(page, worst.d * sim010.DAY);
      found(`SIM-010 opposition ${worst.index} day ${worst.d}`, w, worst);
      await snap('12', 'sim010-worst-overlap');
    });

    test('SIM-015', async ({ page }) => {
      const snap = shooter(page, w);
      await sim015.openSim(page);
      await snap('13', 'sim015-ready');
      // Its numbers never move: they cover one another most when all rectangles are marked.
      await sim015.toMarked(page);
      await installMeasure(page);
      found('SIM-015 marked', w, await page.evaluate(() => window.covered()));
      await snap('14', 'sim015-worst-overlap');
    });
  });
}
