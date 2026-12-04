import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import {
  DAY,
  HOUR,
  openSim,
  state,
  clock,
  scrubTo,
  setSpeed,
  value,
  words,
  cell,
  rowDates,
  chooseDate,
  snapshot,
} from './sim011-helpers.js';

const toggle = (page) => tid(page, 'play-toggle');

for (const vp of VIEWPORTS) {
  test.describe(`SIM-011 controls at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('play, pause, resume and reset', async ({ page }) => {
      await openSim(page);
      await toggle(page).click();
      await page.waitForFunction((h) => window.sim011.clock.time > h, HOUR);
      await toggle(page).click();
      const frozen = (await clock(page)).time;
      await page.waitForTimeout(150);
      expect((await clock(page)).time).toBe(frozen);
      await expect(toggle(page)).toHaveText(SK['controls.resume']);
      await toggle(page).click();
      await page.waitForFunction((t) => window.sim011.clock.time > t, frozen);
      await tid(page, 'reset').click();
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped' });
    });

    test('steps night by night and writes a row for each', async ({ page }) => {
      await openSim(page);
      await tid(page, 'next-night').click();
      await tid(page, 'next-night').click();
      expect(await rowDates(page)).toEqual([
        words(7, 1, 1610),
        words(8, 1, 1610),
        words(9, 1, 1610),
        ...Array(6).fill(''),
      ]);
      await expect(value(page, 'date')).toHaveText(words(9, 1, 1610));
      await tid(page, 'previous-night').click();
      await expect(value(page, 'date')).toHaveText(words(8, 1, 1610));
      expect((await rowDates(page)).filter(Boolean)).toHaveLength(2);
      await scrubTo(page, 8 * DAY);
      await expect(tid(page, 'next-night')).toBeDisabled();
      expect((await rowDates(page)).filter(Boolean)).toHaveLength(9);
    });

    test('chooses a night of 1610 from its list', async ({ page }) => {
      await openSim(page);
      await tid(page, 'night').selectOption({ label: words(13, 1, 1610) });
      await expect(value(page, 'date')).toHaveText(words(13, 1, 1610));
      expect(await rowDates(page)).toEqual([words(13, 1, 1610), ...Array(8).fill('')]);
    });

    test('changes to the second part and takes a date there', async ({ page }) => {
      await openSim(page);
      await tid(page, 'part-modern').click();
      await expect(tid(page, 'part-modern')).toHaveAttribute('aria-pressed', 'true');
      await expect(value(page, 'date')).toHaveText(words(1, 1, 2027));
      await expect(tid(page, 'night')).toBeHidden();
      await expect(page.locator('[data-region="dates"]')).toContainText(
        SK['sim011.partnote.modern'],
      );
      await expect(tid(page, 'month').locator('option').first()).toHaveText(SK['sim011.month.1']);
      await chooseDate(page, 10, 3, 2012);
      await expect(value(page, 'date')).toHaveText(words(10, 3, 2012));
      expect((await clock(page)).end).toBe(29 * DAY);
      await expect(cell(page, 'io', 'place')).toHaveText(SK['sim011.place.front']);
      // A day a month does not have is taken as its last one.
      await chooseDate(page, 31, 2, 2027);
      await expect(tid(page, 'day')).toHaveValue('28');
      await chooseDate(page, 31, 12, 2050);
      await expect(value(page, 'date')).toHaveText(words(31, 12, 2050));
      await expect(tid(page, 'next-night')).toBeDisabled();
      await tid(page, 'part-galileo').click();
      await expect(value(page, 'date')).toHaveText(words(7, 1, 1610));
    });

    test('shows names and colours on request, apart from the label switch', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'label-tel-io')).toBeHidden();
      const plain = await tid(page, 'stage').evaluate((c) => c.toDataURL());
      await tid(page, 'names-switch').click();
      await expect(tid(page, 'label-tel-callisto')).toHaveText(SK['sim011.moon.callisto']);
      await expect(tid(page, 'label-top-ganymede')).toHaveText(SK['sim011.moon.ganymede']);
      await expect(page.locator('[data-region="notebook"] .letter:visible')).toHaveCount(4);
      expect(await tid(page, 'stage').evaluate((c) => c.toDataURL())).not.toBe(plain);
      await tid(page, 'labels-switch').click();
      await expect(tid(page, 'label-tel-callisto')).toBeHidden();
      await expect(tid(page, 'names-switch')).toBeChecked();
    });

    test('marks a hidden moon in the view from above (SIM-011.7)', async ({ page }) => {
      await openSim(page);
      await chooseDate(page, 10, 1, 2026);
      await expect(tid(page, 'label-top-ganymede')).toHaveText(SK['sim011.label.behind']);
      await tid(page, 'names-switch').click();
      await expect(tid(page, 'label-top-ganymede')).toHaveText(
        SK['sim011.label.namedBehind'].replace('{moon}', SK['sim011.moon.ganymede']),
      );
      await expect(tid(page, 'label-tel-ganymede')).toBeHidden();
      await expect(cell(page, 'ganymede', 'place')).toHaveText(SK['sim011.place.behind']);
    });

    test('states its time scale and takes another', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'timescale')).toHaveText(SK['sim011.timescale'].replace('{hours}', 6));
      await setSpeed(page, 24);
      expect((await clock(page)).rate).toBe(24 * HOUR);
      await expect(tid(page, 'timescale')).toHaveText(
        SK['sim011.timescale'].replace('{hours}', 24),
      );
    });

    test('goes in whole nights with reduced motion', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      await expect(tid(page, 'timescale')).toHaveText(SK['sim011.timescaleStepped']);
      await expect(tid(page, 'speed')).toBeDisabled();
      await expect(page.locator('[data-region="controls"]')).toContainText(SK['sim011.stepped']);
      await toggle(page).click();
      await page.waitForFunction(() => window.sim011.session.getState().night >= 1);
      const s = await state(page);
      expect((s.time - s.window.start) % DAY).toBe(0);
    });

    test('reset restores everything, pictures included', async ({ page }) => {
      await openSim(page);
      const initial = await snapshot(page);
      await chooseDate(page, 20, 6, 2030);
      await tid(page, 'next-night').click();
      await tid(page, 'names-switch').click();
      await tid(page, 'labels-switch').click();
      await setSpeed(page, 12);
      await tid(page, 'reset').click();
      await page.evaluate(() => window.scrollTo(0, 0));
      expect(await snapshot(page)).toEqual(initial);
    });

    test('works by keyboard, in the order it is seen', async ({ page }) => {
      await openSim(page);
      const seen = [];
      for (let i = 0; i < 9; i++) {
        await page.keyboard.press('Tab');
        seen.push(await page.evaluate(() => document.activeElement?.dataset?.testid ?? null));
      }
      expect(seen).toEqual([
        'part-galileo',
        'part-modern',
        'night',
        'reset',
        'play-toggle',
        'speed',
        'scrub',
        'next-night',
        'names-switch',
      ]);
    });
  });
}
