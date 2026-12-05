import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import {
  MEGAYEAR,
  openSim,
  state,
  clock,
  scrubTo,
  setDark,
  setDistance,
  setSpeed,
  value,
  share,
  snapshot,
} from './sim012-helpers.js';

const toggle = (page) => tid(page, 'play-toggle');

for (const vp of VIEWPORTS) {
  test.describe(`SIM-012 controls at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('play, pause, resume and reset', async ({ page }) => {
      await openSim(page);
      await toggle(page).click();
      await page.waitForFunction((y) => window.sim012.clock.time > y, MEGAYEAR);
      await toggle(page).click();
      const frozen = (await clock(page)).time;
      await page.waitForTimeout(150);
      expect((await clock(page)).time).toBe(frozen);
      await expect(toggle(page)).toHaveText(SK['controls.resume']);
      await toggle(page).click();
      await page.waitForFunction((t) => window.sim012.clock.time > t, frozen);
      await tid(page, 'reset').click();
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped' });
    });

    test('the dark matter slider changes the share, the curves and the speed', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'share')).toHaveText(share(80));
      const full = await tid(page, 'stage').evaluate((c) => c.toDataURL());
      await expect(value(page, 'speed')).toHaveText('148');
      await setDark(page, 0);
      await expect(tid(page, 'share')).toHaveText(share(0));
      await expect(tid(page, 'label-halo')).toBeHidden();
      await expect(value(page, 'speed')).toHaveText('86');
      expect(await tid(page, 'stage').evaluate((c) => c.toDataURL())).not.toBe(full);
      await setDark(page, 2);
      await expect(tid(page, 'share')).toHaveText(share(89));
      await expect(tid(page, 'label-halo')).toBeVisible();
    });

    test('the distance slider chooses the marker (SIM-012.8)', async ({ page }) => {
      await openSim(page);
      await setDistance(page, 5);
      await expect(value(page, 'distance')).toHaveText('5.0');
      expect((await state(page)).selected.radius).toBe(5);
    });

    test('states its time scale and takes another', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'timescale')).toHaveText(
        SK['sim012.timescale'].replace('{myr}', '25'),
      );
      await setSpeed(page, 100);
      expect((await clock(page)).rate).toBe(100 * MEGAYEAR);
    });

    test('goes in steps with reduced motion', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      await expect(tid(page, 'timescale')).toHaveText(SK['sim012.timescaleStepped']);
      await expect(tid(page, 'speed')).toBeDisabled();
      await expect(page.locator('[data-region="controls"]')).toContainText(SK['sim012.stepped']);
      await toggle(page).click();
      await page.waitForFunction((y) => window.sim012.clock.time >= 25 * y, MEGAYEAR);
      const { time } = await state(page);
      expect(time % (25 * MEGAYEAR)).toBe(0);
    });

    test('scrubs in the steps the picture takes, with reduced motion', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      await tid(page, 'scrub').focus();
      await page.keyboard.press('ArrowRight');
      expect((await state(page)).time).toBe(25 * MEGAYEAR);
      await toggle(page).click();
      await page.waitForFunction((y) => window.sim012.clock.time > 60 * y, MEGAYEAR);
      await toggle(page).click();
      const [thumb, shown] = await page.evaluate(() => [
        Number(document.querySelector('[data-testid="scrub"]').value),
        window.sim012.session.getState().time,
      ]);
      expect(thumb).toBe(shown);
    });

    test('reset restores everything, pictures included', async ({ page }) => {
      await openSim(page);
      const initial = await snapshot(page);
      await setDark(page, 0.3);
      await setDistance(page, 7);
      await setSpeed(page, 100);
      await scrubTo(page, 600 * MEGAYEAR);
      await tid(page, 'labels-switch').click();
      await tid(page, 'reset').click();
      await page.evaluate(() => window.scrollTo(0, 0));
      expect(await snapshot(page)).toEqual(initial);
    });

    test('works by keyboard, in the order it is seen', async ({ page }) => {
      await openSim(page);
      const seen = [];
      for (let i = 0; i < 7; i++) {
        await page.keyboard.press('Tab');
        seen.push(await page.evaluate(() => document.activeElement?.dataset?.testid ?? null));
      }
      expect(seen).toEqual([
        'dark',
        'distance',
        'reset',
        'play-toggle',
        'speed',
        'scrub',
        'labels-switch',
      ]);
      await page.keyboard.press('Shift+Tab');
      for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Home');
      await expect(tid(page, 'distance')).toHaveValue('1');
    });
  });
}
