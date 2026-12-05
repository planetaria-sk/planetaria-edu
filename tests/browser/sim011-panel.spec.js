import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, boxes, tid } from './helpers.js';
import { DAY, MOONS, openSim, scrubTo, value, words, cell, chooseDate } from './sim011-helpers.js';

const ROWS = ['date', 'time', 'distance', 'light'];

for (const vp of VIEWPORTS) {
  test.describe(`SIM-011 panel at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('shows the values of the model on the first night (SIM-011.12)', async ({ page }) => {
      await openSim(page);
      const rows = await page
        .locator('[data-row]')
        .evaluateAll((all) => all.map((e) => e.dataset.row));
      expect(rows).toEqual(ROWS);
      await expect(value(page, 'date')).toHaveText(words(7, 1, 1610));
      await expect(value(page, 'time')).toHaveText('17:00 UT');
      await expect(value(page, 'distance')).toHaveText('4.27');
      await expect(value(page, 'light')).toHaveText('35.5');
      for (const [moon, offset, side] of [
        ['io', '5.8', 'east'],
        ['europa', '6.0', 'east'],
        ['ganymede', '14.2', 'west'],
        ['callisto', '23.9', 'east'],
      ]) {
        await expect(cell(page, moon, 'name')).toHaveText(SK[`sim011.moon.${moon}`]);
        await expect(cell(page, moon, 'offset')).toHaveText(offset);
        await expect(cell(page, moon, 'side')).toHaveText(SK[`sim011.side.${side}`]);
        await expect(cell(page, moon, 'place')).toHaveText(SK['sim011.place.clear']);
      }
    });

    test('moves nothing when values, nights, parts or names change', async ({ page }) => {
      await openSim(page);
      const measure = async () => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const cells = await page
          .locator('tr[data-moon] > *')
          .evaluateAll((all) => all.map((e) => e.getBoundingClientRect().toJSON()));
        return { boxes: await boxes(page), cells };
      };
      const first = await measure();
      for (const step of [
        () => scrubTo(page, 2.4 * DAY),
        () => scrubTo(page, 5 * DAY),
        () => scrubTo(page, 8 * DAY),
        () => tid(page, 'names-switch').click(),
        () => chooseDate(page, 30, 9, 2030),
        () => chooseDate(page, 10, 3, 2012),
        () => scrubTo(page, 29 * DAY),
      ]) {
        await step();
        expect(await measure()).toEqual(first);
      }
      expect(MOONS).toHaveLength(4);
    });
  });
}
