import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, boxes, tid } from './helpers.js';
import { DAY, SPAN, AT_OPPOSITION, openSim, scrubTo, value, words } from './sim010-helpers.js';

const ROWS = [
  'date',
  'distance',
  'longitude',
  'motion',
  'opposition',
  'station1',
  'station2',
  'days',
  'arc',
];

for (const vp of VIEWPORTS) {
  test.describe(`SIM-010 panel at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('shows the values of the model at the opposition of 2027', async ({ page }) => {
      await openSim(page);
      await scrubTo(page, AT_OPPOSITION);
      const rows = await page
        .locator('[data-row]')
        .evaluateAll((all) => all.map((e) => e.dataset.row));
      expect(rows).toEqual(ROWS);
      for (const row of ROWS) {
        await expect(page.locator(`[data-row="${row}"] .label`)).toHaveText(
          SK[`sim010.panel.${row}`],
        );
      }
      await expect(value(page, 'date')).toHaveText(words(19, 2, 2027));
      await expect(value(page, 'distance')).toHaveText('101.4');
      await expect(value(page, 'longitude')).toHaveText('150.6');
      await expect(value(page, 'motion')).toHaveText(SK['sim010.motion.retrograde']);
      await expect(value(page, 'opposition')).toHaveText(words(19, 2, 2027));
      await expect(value(page, 'station1')).toHaveText(words(10, 1, 2027));
      await expect(value(page, 'station2')).toHaveText(words(1, 4, 2027));
      await expect(value(page, 'days')).toHaveText('81');
      await expect(value(page, 'arc')).toHaveText('19.5');
      for (const [row, key] of [
        ['distance', 'units.millionKm'],
        ['longitude', 'units.degree'],
        ['days', 'units.day'],
        ['arc', 'units.degree'],
      ]) {
        await expect(page.locator(`[data-row="${row}"] .unit`)).toHaveText(SK[key]);
      }
      await scrubTo(page, 10 * DAY);
      await expect(value(page, 'motion')).toHaveText(SK['sim010.motion.direct']);
      // 10 January 2027, the day of the first stationary point (A14).
      await scrubTo(page, 60 * DAY);
      await expect(value(page, 'motion')).toHaveText(SK['sim010.motion.station']);
      await scrubTo(page, 61 * DAY);
      await expect(value(page, 'motion')).toHaveText(SK['sim010.motion.retrograde']);
    });

    test('moves nothing when values change', async ({ page }) => {
      await openSim(page);
      const measure = async () => {
        await page.evaluate(() => window.scrollTo(0, 0));
        return boxes(page);
      };
      const first = await measure();
      for (const [index, offset] of [
        [null, AT_OPPOSITION],
        [null, 60 * DAY],
        [null, SPAN],
        [0, SPAN],
        [117, 77 * DAY],
        // 30 September: the longest month name.
        [112, 0],
      ]) {
        if (index !== null) await tid(page, 'opposition').selectOption({ index });
        await scrubTo(page, offset);
        expect(await measure(), `${index} ${offset}`).toEqual(first);
      }
    });
  });
}
