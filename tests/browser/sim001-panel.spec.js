import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, boxes, tid } from './helpers.js';
import {
  CLEAR,
  DISRUPTED,
  BLOCKED,
  END,
  openSim,
  value,
  scrubTo,
  waitForPhase,
  holdSignalAt,
  at,
} from './sim001-helpers.js';

const STATUSES = ['ready', 'outbound', 'inbound', 'received', 'disrupted', 'blocked', 'ignored'];

for (const vp of VIEWPORTS) {
  test.describe(`SIM-001 numeric panel at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('nothing moves or resizes in any state', async ({ page }) => {
      await openSim(page);
      const base = await boxes(page);
      expect(Object.keys(base).length).toBeGreaterThan(20);
      // Boxes are relative to the window, and clicking may scroll it: measure from the top.
      const same = async (what) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        expect(await boxes(page), what).toEqual(base);
      };
      for (const time of [DISRUPTED, BLOCKED, END, at(2000, 5, 28), CLEAR]) {
        await scrubTo(page, time);
        await same(`date ${time}`);
      }
      for (const preset of ['preset-nearest', 'preset-farthest']) {
        await tid(page, preset).click();
        await same(preset);
      }
      await tid(page, 'sun-switch').click();
      await same('sun effects off');
      await holdSignalAt(page, 0.5);
      await same('signal outbound');
      await tid(page, 'play-toggle').click();
      await waitForPhase(page, 'received');
      await same('received');
      await tid(page, 'reset').click();
      await tid(page, 'play-toggle').click();
      for (let i = 0; i < 4; i++) {
        await page.waitForTimeout(150);
        await same('running');
      }
    });

    test('the longest strings and extreme numbers fit their cells', async ({ page }) => {
      await openSim(page);
      const base = await boxes(page);
      for (const status of STATUSES) {
        await page.evaluate(
          (text) => window.sim001.panel.setText('status', text),
          SK[`sim001.status.${status}`],
        );
        await expect(value(page, 'status')).toHaveText(SK[`sim001.status.${status}`]);
        expect(await boxes(page), status).toEqual(base);
      }
      await page.evaluate((month) => {
        window.sim001.panel.setText('date', `28.\u00a0${month}\u00a02049`);
        window.sim001.panel.setValue('distance', 401.4);
        window.sim001.panel.setValue('roundTrip', 44.5);
      }, SK['date.month.9']);
      expect(await boxes(page)).toEqual(base);
      const overflow = await page.evaluate(
        () =>
          [...document.querySelectorAll('[data-row] .value')].filter(
            (e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1,
          ).length,
      );
      expect(overflow).toBe(0);
    });
  });
}
