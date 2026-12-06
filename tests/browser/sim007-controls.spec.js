import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import {
  DAY,
  PRESETS,
  choose,
  clock,
  fill,
  openSim,
  scrubTo,
  setDistance,
  setPeriod,
  setSpeed,
  snapshot,
  state,
} from './sim007-helpers.js';

const toggle = (page) => tid(page, 'play-toggle');
const picture = (page, id) => tid(page, id).evaluate((c) => c.toDataURL());

for (const vp of VIEWPORTS) {
  test.describe(`SIM-007 controls at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('play, pause, resume and reset (SIM-007.1)', async ({ page }) => {
      await openSim(page);
      await toggle(page).click();
      await page.waitForFunction((d) => window.sim007.clock.time > d, DAY / 2);
      await toggle(page).click();
      const frozen = (await clock(page)).time;
      await page.waitForTimeout(150);
      expect((await clock(page)).time).toBe(frozen);
      await expect(toggle(page)).toHaveText(SK['controls.resume']);
      await toggle(page).click();
      await page.waitForFunction((t) => window.sim007.clock.time > t, frozen);
      await tid(page, 'reset').click();
      expect(await clock(page)).toMatchObject({ time: 0, state: 'stopped' });
    });

    test('playing changes the sky and the chart, not the distances (SIM-007.2)', async ({
      page,
    }) => {
      await openSim(page);
      const before = {
        sky: await picture(page, 'stage'),
        space: await picture(page, 'space'),
        chart: await picture(page, 'chart'),
      };
      await scrubTo(page, 2 * DAY);
      expect(await picture(page, 'stage')).not.toBe(before.sky);
      expect(await picture(page, 'chart')).not.toBe(before.chart);
      expect(await picture(page, 'space')).toBe(before.space);
    });

    test('the sliders set period and distance of one star (SIM-007.3, .6)', async ({ page }) => {
      await openSim(page);
      const b = (await state(page)).stars.b;
      await setPeriod(page, 'a', 12.5);
      await setDistance(page, 'a', 4000);
      const after = await state(page);
      expect(after.stars.a).toMatchObject({ periodDays: 12.5, distance: 4000 });
      expect(after.stars.b).toEqual(b);
      await expect(tid(page, 'period-a-readout')).toHaveText(/^12.5\s?d$/);
      await expect(tid(page, 'distance-a-readout')).toHaveText(/^4\.00\s?kpc$/);
      await setDistance(page, 'a', 500);
      await expect(tid(page, 'distance-a-readout')).toHaveText(/^500\s?pc$/);
      await expect(tid(page, 'preset')).toHaveValue('custom');
    });

    test('the arrow keys walk the distance sliders without sticking (SIM-007.2)', async ({
      page,
    }) => {
      await openSim(page);
      const slider = tid(page, 'distance-a');
      const press = async (key, times) => {
        for (let i = 0; i < times; i++) await page.keyboard.press(key);
      };
      await slider.focus();
      await press('ArrowRight', 5);
      await expect(slider).toHaveValue('3005');
      expect((await state(page)).stars.a.distance).toBe(1010);
      await press('ArrowLeft', 5);
      await expect(slider).toHaveValue('3000');
      await press('End', 1);
      await press('ArrowLeft', 5);
      await expect(slider).toHaveValue('4296');
      // A position that gives the distance of the preset still goes back with a reset.
      await choose(page, 'equal');
      await expect(slider).toHaveValue('3000');
      await slider.focus();
      await press('ArrowRight', 1);
      await expect(slider).toHaveValue('3001');
      await tid(page, 'reset').click();
      await expect(slider).toHaveValue('3000');
      await slider.focus();
      await press('ArrowRight', 1);
      await choose(page, 'double');
      await expect(slider).toHaveValue('3000');
    });

    test('shows the time of the picture with reduced motion (SIM-007.12)', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      await page.evaluate((time) => window.sim007.clock.seek(time), 1.78 * DAY);
      expect((await state(page)).days).toBe(1.5);
      await expect(tid(page, 'scrub-readout')).toHaveText(/^1\.5\s?d$/);
      await expect(tid(page, 'scrub')).toHaveValue(String(1.5 * DAY));
    });

    test('each preset sets both stars (SIM-007.8)', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'preset').locator('option:not([hidden])')).toHaveText(
        PRESETS.map((p) => SK[`sim007.preset.${p}`]),
      );
      for (const preset of PRESETS) {
        await choose(page, preset);
        const s = await state(page);
        expect(s.preset).toBe(preset);
        await expect(tid(page, 'period-b')).toHaveValue(String(s.stars.b.periodDays));
        await expect(tid(page, 'distance-b')).toHaveValue(
          String(Math.round(1000 * Math.log10(s.stars.b.distance))),
        );
      }
      await choose(page, 'tenfold');
      await expect(tid(page, 'distance-b-readout')).toHaveText(/^10.0\s?kpc$/);
    });

    test('says when a period is outside the calibration and the axis widened', async ({ page }) => {
      await openSim(page);
      const chart = page.locator('[data-region="view-chart"]');
      await expect(tid(page, 'note-extrapolated')).toBeHidden();
      await expect(tid(page, 'note-widened')).toBeHidden();
      await setPeriod(page, 'a', 2.5);
      await expect(tid(page, 'note-extrapolated')).toBeVisible();
      // Two bright stars alike: the one band is widened upward.
      await setPeriod(page, 'a', 60);
      await setDistance(page, 'a', 500);
      await setDistance(page, 'b', 500);
      await setPeriod(page, 'b', 60);
      await expect(tid(page, 'note-widened')).toBeVisible();
      await expect(tid(page, 'note-widened')).toContainText('rozšírená');
      await expect(chart.locator('.tick.magnitude').first()).toHaveText('2');
    });

    test('breaks the axis in two bands when the means differ by much, and says by how much', async ({
      page,
    }) => {
      await openSim(page);
      const chart = page.locator('[data-region="view-chart"]');
      await expect(chart.locator('.tick.break')).toBeHidden();
      await setDistance(page, 'b', 20000);
      await expect(tid(page, 'note-widened')).toBeVisible();
      await expect(tid(page, 'note-widened')).toContainText('prerušená');
      await expect(chart.locator('.tick.break').first()).toBeVisible();
      const s = await state(page);
      const difference = Math.abs(s.stars.a.apparentMean - s.stars.b.apparentMean);
      await expect(chart.locator('.tick.break').first()).toHaveText(
        fill('sim007.chart.break', { value: difference.toFixed(1) }),
      );
      await choose(page, 'equal');
      await expect(chart.locator('.tick.break').first()).toBeHidden();
    });

    test('states its time scale and takes another (SIM-007.12)', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'timescale')).toHaveText(fill('sim007.timescale', { days: '2' }));
      await setSpeed(page, 10);
      expect((await clock(page)).rate).toBe(10 * DAY);
      await expect(tid(page, 'timescale')).toHaveText(fill('sim007.timescale', { days: '10' }));
    });

    test('goes in half-day steps with reduced motion (SIM-007.12)', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      await expect(tid(page, 'timescale')).toHaveText(SK['sim007.timescaleStepped']);
      await expect(tid(page, 'speed')).toBeDisabled();
      await tid(page, 'step').click();
      expect((await state(page)).time).toBe(DAY / 2);
      await tid(page, 'scrub').focus();
      await page.keyboard.press('ArrowRight');
      expect((await state(page)).days).toBeCloseTo(1, 9);
      await tid(page, 'reset').click();
      await toggle(page).click();
      await page.waitForFunction((d) => window.sim007.clock.time > 1.2 * d, DAY);
      await toggle(page).click();
      expect((await state(page)).time % (DAY / 2)).toBe(0);
      await scrubTo(page, 120 * DAY);
      await expect(tid(page, 'step')).toBeDisabled();
    });

    test('has no step button without reduced motion', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'step')).toBeHidden();
    });

    test('the label switch hides and shows every label (SIM-007.12)', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'label-sky-a')).toBeVisible();
      await tid(page, 'labels-switch').click();
      await expect(tid(page, 'label-sky-a')).toBeHidden();
      await expect(tid(page, 'label-chart-b')).toBeHidden();
      await expect(page.locator('.tick').first()).toBeVisible();
      await tid(page, 'labels-switch').click();
      await expect(tid(page, 'label-sky-a')).toBeVisible();
    });

    test('reset restores everything, pictures included', async ({ page }) => {
      await openSim(page);
      const initial = await snapshot(page);
      await choose(page, 'tenfold');
      await setPeriod(page, 'a', 40);
      await setSpeed(page, 10);
      await scrubTo(page, 60 * DAY);
      await tid(page, 'labels-switch').click();
      await tid(page, 'reset').click();
      await page.evaluate(() => window.scrollTo(0, 0));
      expect(await snapshot(page)).toEqual(initial);
    });

    test('works by keyboard, in the order it is seen', async ({ page }) => {
      await openSim(page);
      const seen = [];
      for (let i = 0; i < 11; i++) {
        await page.keyboard.press('Tab');
        seen.push(await page.evaluate(() => document.activeElement?.dataset?.testid ?? null));
      }
      expect(seen).toEqual([
        'preset',
        'period-a',
        'distance-a',
        'period-b',
        'distance-b',
        'place-b',
        'reset',
        'play-toggle',
        'speed',
        'scrub',
        'labels-switch',
      ]);
      for (let i = 0; i < 6; i++) await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('End');
      await expect(tid(page, 'distance-b')).toHaveValue('6000');
    });

    test('the sliders are named with their star', async ({ page }) => {
      await openSim(page);
      await expect(
        page.getByRole('slider', { name: fill('sim007.period.aria', { star: 'B' }) }),
      ).toHaveAttribute('data-testid', 'period-b');
      await expect(
        page.getByRole('slider', { name: fill('sim007.distance.aria', { star: 'A' }) }),
      ).toHaveAttribute('data-testid', 'distance-a');
    });
  });
}
