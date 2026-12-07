// SIM-014, stage three, item 2: the row of the phases stands on the first screen with the rest of
// the module at 1440 x 900 and 1024 x 768, also with the wider font; the night picture keeps its
// shape and its room.
import { test, expect } from '@playwright/test';
import { tid } from './helpers.js';
import { openSim } from './sim014-helpers.js';

const WIDER = "Verdana, 'DejaVu Sans', sans-serif";

for (const [width, height] of [
  [1440, 900],
  [1024, 768],
]) {
  for (const family of [null, WIDER]) {
    test(`${width}x${height}${family ? ' wider font' : ''}: the row of the phases is on the first screen`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await openSim(page);
      if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
      await page.evaluate(() => window.sim014.renderFrame({ part: 'day', step: 'phases' }));
      await page.waitForTimeout(100);
      const row = await page.locator('[data-region="phases"]').boundingBox();
      const stage = await tid(page, 'stage').boundingBox();
      expect(row.y + row.height).toBeLessThanOrEqual(height);
      expect(stage.y + stage.height).toBeLessThanOrEqual(height);
      for (const id of ['phase-0', 'phase-4']) {
        const b = await tid(page, id).boundingBox();
        expect(b.y + b.height, id).toBeLessThanOrEqual(height);
      }
    });
  }

  test(`${width}x${height}: the night picture keeps a shape of at most 1.8 to 1`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await openSim(page);
    await page.evaluate(() => window.sim014.renderFrame({ part: 'night' }));
    const box = await tid(page, 'stage').boundingBox();
    expect(box.width / box.height).toBeLessThanOrEqual(1.8);
  });
}

// Stage four, item 11: the day picture keeps its proportions at 1024 x 768 and is not a strip; the
// scale and assumption statements stand directly under the picture, one line of the kind above.
test.describe('the day part at 1024 x 768 (owner, stage four)', () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test('the picture is as proportioned as at 1440 and at least 300 px high, with the row and the table on the first screen', async ({
    page,
  }) => {
    await openSim(page);
    await page.evaluate(() => window.sim014.renderFrame({ part: 'day', step: 'phases' }));
    await page.waitForTimeout(100);
    const stage = await tid(page, 'stage').boundingBox();
    expect(stage.height).toBeGreaterThanOrEqual(300);
    expect(stage.width / stage.height).toBeLessThanOrEqual(1.95 + 0.05);
    expect(stage.width / stage.height).toBeGreaterThanOrEqual(1.95 - 0.05);
    const row = await page.locator('[data-region="phases"]').boundingBox();
    expect(row.y + row.height).toBeLessThanOrEqual(768);
    const table = await page.locator('[data-region="panel"]').boundingBox();
    expect(table.y + table.height).toBeLessThanOrEqual(768);
  });

  test('one line of the kind above the module; the scale and the assumptions directly under the picture', async ({
    page,
  }) => {
    await openSim(page);
    await page.evaluate(() => window.sim014.renderFrame({ part: 'day', step: 'phases' }));
    const header = page.locator('.sim-header > p');
    await expect(header).toHaveCount(1);
    await expect(header).toHaveAttribute('data-region', 'kind');
    const picture = await tid(page, 'stage').boundingBox();
    const scale = await page.locator('[data-region="scale"]').boundingBox();
    const assumptions = await page.locator('[data-region="assumptions"]').boundingBox();
    expect(scale.y).toBeGreaterThanOrEqual(picture.y + picture.height - 1);
    expect(assumptions.y).toBeGreaterThan(scale.y);
    // They are said of the day part: the night picture has its three short lines only.
    await page.evaluate(() => window.sim014.renderFrame({ part: 'night' }));
    await expect(page.locator('[data-region="scale"]')).toBeHidden();
    await expect(page.locator('[data-region="assumptions"]')).toBeHidden();
  });
});
