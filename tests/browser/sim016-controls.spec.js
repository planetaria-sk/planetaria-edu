import { test, expect } from '@playwright/test';
import { SK, tid } from './helpers.js';
import {
  openSim,
  state,
  clock,
  holdAt,
  scrubTo,
  row,
  star,
  starsOf,
  stageImage,
} from './sim016-helpers.js';
import { nextStep } from '../../site/lib/core/star-field-state.js';

const s = (key) => SK[`sim016.${key}`] ?? `missing ${key}`;
const named = (number, status) =>
  s('aria.starState')
    .replace('{number}', String(number))
    .replace('{state}', s(`state.${status}`));

test.describe('SIM-016 controls', () => {
  test('starts, pauses, resumes and resets, twenty days a second', async ({ page }) => {
    await openSim(page);
    const toggle = tid(page, 'play-toggle');
    await expect(toggle).toHaveText(s('start'));
    expect((await clock(page)).rate).toBe(20);
    const before = await stageImage(page);
    await toggle.click();
    await expect.poll(async () => (await clock(page)).time).toBeGreaterThan(4);
    await toggle.click();
    await expect(toggle).toHaveText(SK['controls.resume']);
    const held = (await clock(page)).time;
    await toggle.click();
    await expect.poll(async () => (await clock(page)).time).toBeGreaterThan(held);
    await tid(page, 'reset').click();
    expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped', finished: false });
    expect(await stageImage(page)).toBe(before);
    await expect(toggle).toHaveText(s('start'));
  });

  test('scrubs through the run, and the rows fill in the order of discovery', async ({ page }) => {
    await openSim(page);
    const stars = await starsOf(page);
    for (const time of [25, 70, 170, 50]) {
      await scrubTo(page, time);
      for (let n = 1; n <= 7; n++) {
        // The star that dims once is found early (A60).
        if (stars[n - 1].first < time) {
          await expect(row(page, n)).toBeEnabled();
          await expect(star(page, n)).toBeVisible();
        } else {
          await expect(row(page, n)).toBeDisabled();
          await expect(star(page, n)).toBeHidden();
        }
      }
    }
    const found = stars.filter((one) => one.first < 70).sort((a, b) => a.first - b.first);
    await scrubTo(page, 70);
    const last = String(found.at(-1).number);
    await expect(tid(page, 'status')).toHaveText(s('status.discovered').replace('{number}', last));
    await expect(tid(page, 'status')).toHaveAttribute('aria-live', 'polite');
  });

  test('chooses a star from its row and a row from its star, by pointer', async ({ page }) => {
    await openSim(page);
    await holdAt(page, 150);
    await row(page, 2).click();
    await expect(star(page, 2)).toHaveAttribute('aria-pressed', 'true');
    await expect(row(page, 2)).toHaveAttribute('aria-expanded', 'true');
    const chosen = await stageImage(page);
    await star(page, 4).click();
    await expect(row(page, 4)).toHaveAttribute('aria-expanded', 'true');
    await expect(row(page, 2)).toHaveAttribute('aria-expanded', 'false');
    expect(await stageImage(page)).not.toBe(chosen);
    await star(page, 4).click();
    expect((await state(page)).selected).toBeNull();
  });

  test('chooses by keyboard both ways', async ({ page }) => {
    await openSim(page);
    await holdAt(page, 170);
    await row(page, 1).focus();
    await page.keyboard.press('Enter');
    await expect(star(page, 1)).toHaveAttribute('aria-pressed', 'true');
    await star(page, 3).focus();
    await page.keyboard.press('Space');
    await expect(row(page, 3)).toHaveAttribute('aria-expanded', 'true');
    const { status } = (await state(page)).stars[2];
    await expect(star(page, 3)).toHaveAccessibleName(named(3, status));
  });

  test('hides the numbers on the image with the label switch; reset restores', async ({ page }) => {
    await openSim(page);
    await holdAt(page, 150);
    await expect(tid(page, 'label-star-1')).toBeVisible();
    await tid(page, 'labels-switch').uncheck();
    await expect(tid(page, 'label-star-1')).toBeHidden();
    await expect(star(page, 1)).toBeVisible();
    await expect(row(page, 1).locator('.row-number')).toBeVisible();
    await row(page, 1).click();
    await tid(page, 'reset').click();
    await expect(tid(page, 'labels-switch')).toBeChecked();
    expect((await state(page)).selected).toBeNull();
  });

  test('steps from change to change with reduced motion, and nothing runs', async ({ page }) => {
    await openSim(page, { reducedMotion: true });
    await expect(tid(page, 'play-toggle')).toBeDisabled();
    const step = tid(page, 'step');
    await expect(step).toHaveText(s('step'));
    const stars = await starsOf(page);
    const times = [];
    for (let time = 0; time < 400 && times.length < 40; times.push(time)) {
      time = nextStep(stars, time);
    }
    // Through the changes of state of every star, not through every dip, then to the end.
    expect(times.length).toBeLessThanOrEqual(19);
    for (const time of times) {
      await step.click();
      expect((await clock(page)).time).toBeCloseTo(time, 9);
    }
    await expect(tid(page, 'play-toggle')).toBeDisabled();
    expect((await clock(page)).time).toBe(400);
    await expect(step).toBeDisabled();
    await tid(page, 'reset').click();
    await expect(step).toBeEnabled();
  });

  test('has no step button when motion is allowed', async ({ page }) => {
    await openSim(page);
    await expect(tid(page, 'step')).toBeHidden();
    await expect(tid(page, 'play-toggle')).toBeEnabled();
  });
});
