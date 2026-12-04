import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import {
  SHOWN,
  openSim,
  state,
  phase,
  holdAt,
  freezeAt,
  toMarked,
  toFilled,
  clickRect,
  chosen,
} from './sim015-helpers.js';

const canvas = (page) => tid(page, 'stage').evaluate((c) => c.toDataURL());
const visible = (page, kind) => page.locator(`[data-testid^="${kind}-"]:visible`).count();

for (const vp of VIEWPORTS) {
  test.describe(`SIM-015 controls at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('the first button marks one rectangle after another', async ({ page }) => {
      await openSim(page);
      const plain = await canvas(page);
      await tid(page, 'find').click();
      await expect(tid(page, 'find')).toBeDisabled();
      await expect(tid(page, 'save')).toBeDisabled();
      await freezeAt(page, 0.25);
      expect(await visible(page, 'tag')).toBe(3);
      await expect(tid(page, 'status')).toContainText(SK['sim015.status.marking']);
      expect(await canvas(page)).not.toBe(plain);
      await page.evaluate(() => window.sim015.clock.resume());
      await expect(tid(page, 'save')).toBeEnabled({ timeout: 6000 });
      expect(await phase(page)).toBe('marked');
      expect(await visible(page, 'tag')).toBe(SHOWN);
    });

    test('the second button sends the copies from the image to the library', async ({ page }) => {
      await openSim(page);
      await toMarked(page);
      const rect = await tid(page, 'rect-1').boundingBox();
      await tid(page, 'save').click();
      await expect(tid(page, 'save')).toBeDisabled();
      await freezeAt(page, 3.5 + 0.01);
      await expect(tid(page, 'status')).toContainText(SK['sim015.status.travelling']);
      const leaving = await tid(page, 'cutout-1').boundingBox();
      expect(Math.abs(leaving.x - rect.x)).toBeLessThan(2);
      expect(Math.abs(leaving.y - rect.y)).toBeLessThan(2);
      expect(Math.abs(leaving.width - rect.width)).toBeLessThan(2);
      await expect(tid(page, `cutout-${SHOWN}`)).toBeHidden();
      await holdAt(page, 100);
      const slot = await tid(page, 'slot-1').boundingBox();
      const arrived = await tid(page, 'cutout-1').boundingBox();
      expect(arrived.x).toBeGreaterThanOrEqual(slot.x - 0.5);
      expect(arrived.y).toBeGreaterThanOrEqual(slot.y - 0.5);
      expect(await visible(page, 'cutout')).toBe(SHOWN);
      await expect(tid(page, 'empty')).toBeHidden();
      await expect(tid(page, 'find')).toBeDisabled();
      await expect(tid(page, 'save')).toBeDisabled();
    });

    test('reset returns to the plain image and the empty library, also mid-flight', async ({
      page,
    }) => {
      await openSim(page);
      const initial = {
        canvas: await canvas(page),
        text: await page.evaluate(() => document.body.innerText),
        state: await state(page),
      };
      for (const reach of [
        async () => {
          await tid(page, 'find').click();
          await holdAt(page, 1);
        },
        () => toMarked(page),
        async () => {
          await toMarked(page);
          await tid(page, 'save').click();
          await holdAt(page, 4.6);
        },
        async () => {
          await toFilled(page);
          await clickRect(page, 2);
          await tid(page, 'labels-switch').click();
        },
      ]) {
        await reach();
        await tid(page, 'reset').click();
        expect(await state(page)).toEqual(initial.state);
        expect(await canvas(page)).toBe(initial.canvas);
        expect(await page.evaluate(() => document.body.innerText)).toBe(initial.text);
        expect(await visible(page, 'cutout')).toBe(0);
        await expect(tid(page, 'labels-switch')).toBeChecked();
        await expect(tid(page, 'find')).toBeEnabled();
        await expect(tid(page, 'save')).toBeDisabled();
      }
    });

    test('choosing a rectangle highlights its cut-out, and the other way round', async ({
      page,
    }) => {
      await openSim(page);
      await toFilled(page);
      const before = await canvas(page);
      await clickRect(page, 3);
      expect(await chosen(page)).toBe(3);
      await expect(tid(page, 'slot-4')).toHaveAttribute('aria-pressed', 'true');
      await expect(tid(page, 'rect-4')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('[aria-pressed="true"]')).toHaveCount(2);
      await expect(tid(page, 'status')).toContainText(
        SK['sim015.status.chosen'].replace('{number}', '4'),
      );
      const thick = await tid(page, 'slot-4').evaluate((e) => {
        const own = getComputedStyle(e);
        return [parseFloat(own.borderTopWidth), own.boxShadow];
      });
      const thin = await tid(page, 'slot-5').evaluate((e) => {
        const own = getComputedStyle(e);
        return [parseFloat(own.borderTopWidth), own.boxShadow];
      });
      expect(thick[1]).not.toBe(thin[1]);
      expect(await canvas(page)).not.toBe(before);
      await tid(page, 'slot-10').click();
      expect(await chosen(page)).toBe(9);
      await expect(tid(page, 'rect-10')).toHaveAttribute('aria-pressed', 'true');
      await tid(page, 'slot-10').click();
      expect(await chosen(page)).toBeNull();
      expect(await canvas(page)).toBe(before);
    });

    test('the second button lets go of the chosen object and says what it does (A6)', async ({
      page,
    }) => {
      await openSim(page);
      await toMarked(page);
      await clickRect(page, 3);
      expect(await chosen(page)).toBe(3);
      await tid(page, 'save').click();
      await freezeAt(page, 4.6);
      expect(await chosen(page)).toBeNull();
      await expect(page.locator('[aria-pressed="true"]')).toHaveCount(0);
      await expect(tid(page, 'status')).toContainText(SK['sim015.status.travelling']);
      await holdAt(page, 100);
      await expect(tid(page, 'status')).toContainText(
        SK['sim015.status.filled'].replace('{shown}', SHOWN),
      );
    });

    test('rectangles can be chosen before the library is filled', async ({ page }) => {
      await openSim(page);
      await tid(page, 'slot-1').click({ force: true });
      expect(await chosen(page)).toBeNull();
      await toMarked(page);
      await clickRect(page, 1);
      expect(await chosen(page)).toBe(1);
    });

    test('a tap beside a rectangle takes it, a tap far from all takes none', async ({ page }) => {
      await openSim(page);
      await toMarked(page);
      const box = await tid(page, 'rect-9').boundingBox();
      await page.mouse.click(box.x + box.width + 6, box.y + box.height / 2);
      expect(await chosen(page)).toBe(8);
      const stage = await page.locator('.stage-box').boundingBox();
      await page.mouse.click(stage.x + stage.width * 0.08, stage.y + stage.height * 0.5);
      expect(await chosen(page)).toBe(8);
    });
  });
}

test.describe('SIM-015 keyboard, labels and reduced motion', () => {
  test('each group is one Tab stop, arrows move, Enter and Space choose, Escape clears', async ({
    page,
  }) => {
    await openSim(page);
    await toFilled(page);
    await expect(page.locator('[data-testid^="rect-"][tabindex="0"]')).toHaveCount(1);
    await expect(page.locator('[data-testid^="slot-"][tabindex="0"]')).toHaveCount(1);
    await tid(page, 'rect-1').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(tid(page, 'rect-3')).toBeFocused();
    await page.keyboard.press('Enter');
    expect(await chosen(page)).toBe(2);
    await expect(tid(page, 'slot-3')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    expect(await chosen(page)).toBeNull();
    // The two links of the credit stand between the image and the controls.
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(tid(page, 'reset')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(tid(page, 'labels-switch')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(tid(page, 'slot-3')).toBeFocused();
    await page.keyboard.press('End');
    await page.keyboard.press('Space');
    expect(await chosen(page)).toBe(SHOWN - 1);
    await expect(tid(page, `rect-${SHOWN}`)).toHaveAttribute('aria-pressed', 'true');
    await expect(tid(page, `slot-${SHOWN}`)).toHaveAccessibleName(
      SK['sim015.aria.cutout'].replace('{number}', SHOWN),
    );
  });

  test('both buttons work by keyboard', async ({ page }) => {
    await openSim(page);
    await tid(page, 'find').press('Enter');
    await expect(tid(page, 'save')).toBeEnabled({ timeout: 6000 });
    await tid(page, 'save').press('Space');
    expect(['travelling', 'filled']).toContain(await phase(page));
  });

  test('the switch hides the numbers on the image and in the library, not the marks', async ({
    page,
  }) => {
    await openSim(page);
    await toFilled(page);
    const marked = await canvas(page);
    await expect(page.locator('.body-label:visible')).toHaveCount(2 * SHOWN);
    await tid(page, 'labels-switch').click();
    await expect(page.locator('.body-label:visible')).toHaveCount(0);
    expect(await canvas(page)).toBe(marked);
    expect(await visible(page, 'cutout')).toBe(SHOWN);
  });

  test('with reduced motion each button shows its result at once', async ({ page }) => {
    await openSim(page, { reducedMotion: true });
    await tid(page, 'find').click();
    expect(await phase(page)).toBe('marked');
    expect(await visible(page, 'tag')).toBe(SHOWN);
    await tid(page, 'save').click();
    expect(await phase(page)).toBe('filled');
    expect(await visible(page, 'cutout')).toBe(SHOWN);
    await tid(page, 'reset').click();
    expect(await phase(page)).toBe('ready');
  });
});
