import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, boxes, tid } from './helpers.js';
import { DAY, SPAN, AT_OPPOSITION, openSim, scrubTo, value, text } from './sim009-helpers.js';

const ROWS = [
  ['time', 'panel.time', 'units.day'],
  ['angle', 'panel.angleMars', 'units.degree'],
  ['motion', 'panel.motion', null],
];

// The angle between the Sun and Mars at day 0, 150 days before the opposition, from the radii
// and periods of the NASA fact sheets, worked out here apart from the model of the page.
const APART = 150 * (360 / 365.256 - 360 / 686.98) * (Math.PI / 180);
const AT_START =
  180 -
  (Math.atan2(227.956 * Math.sin(APART), 227.956 * Math.cos(APART) - 149.598) * 180) / Math.PI;

for (const vp of VIEWPORTS) {
  test.describe(`SIM-009 panel at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('shows the values of the model, with units, and no calendar date', async ({ page }) => {
      await openSim(page);
      const rows = await page
        .locator('[data-row]')
        .evaluateAll((all) => all.map((e) => e.dataset.row));
      expect(rows).toEqual(ROWS.map(([row]) => row));
      for (const [row, label, unit] of ROWS) {
        await expect(page.locator(`[data-row="${row}"] .label`)).toHaveText(text(label));
        if (unit) await expect(page.locator(`[data-row="${row}"] .unit`)).toHaveText(SK[unit]);
      }
      await expect(value(page, 'time')).toHaveText('0');
      await expect(value(page, 'angle')).toHaveText(AT_START.toFixed(1));
      await expect(value(page, 'motion')).toHaveText(text('motion.direct'));
      await scrubTo(page, AT_OPPOSITION);
      await expect(value(page, 'angle')).toHaveText('180.0');
      await expect(value(page, 'motion')).toHaveText(text('motion.retrograde'));
      // The first stationary point is at day 113.6.
      for (const [days, motion] of [
        [113, 'direct'],
        [114, 'station'],
        [115, 'retrograde'],
        [186, 'station'],
        [187, 'direct'],
      ]) {
        await scrubTo(page, days * DAY);
        await expect(value(page, 'motion')).toHaveText(text(`motion.${motion}`));
      }
      // No calendar date: neither a month nor a year among the controls and the values.
      for (const region of ['playback', 'panel']) {
        await expect(page.locator(`[data-region="${region}"]`)).not.toContainText(
          /januára|februára|marca|apríla|mája|júna|júla|augusta|septembra|októbra|novembra|decembra|\b(1[5-9]|20)\d\d\b/,
          { useInnerText: true },
        );
      }
    });

    test('moves nothing when values change', async ({ page }) => {
      await openSim(page);
      const measure = async () => {
        await page.evaluate(() => window.scrollTo(0, 0));
        return boxes(page);
      };
      const first = await measure();
      for (const days of [9, 100, 114, 150, 300]) {
        await scrubTo(page, days * DAY);
        expect(await measure(), `${days}`).toEqual(first);
      }
      await scrubTo(page, SPAN);
      await tid(page, 'trace-switch').click();
      expect(await measure()).toEqual(first);
    });
  });
}
