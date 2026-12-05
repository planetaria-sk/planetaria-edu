import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, boxes, tid } from './helpers.js';
import {
  NNBSP,
  PRESETS,
  choose,
  fireAll,
  openSim,
  scrubShare,
  unit,
  value,
} from './sim004-helpers.js';

const ROWS = ['speed', 'circular', 'escape', 'type', 'eccentricity', 'perigee', 'apogee', 'period'];
const NONE = () => SK['panel.noValue'];

/** The values of every speed: speed, type, eccentricity, perigee, apogee, period. */
const EXPECTED = {
  car: ['0.033', 'impact', '0.99998', null, '10', null],
  plane: ['0.250', 'impact', '0.99900', null, '10', null],
  mach1: ['0.340', 'impact', '0.99815', null, '10', null],
  mach5: ['1.701', 'impact', '0.95366', null, '10', null],
  circular: ['7.904', 'circle', '0.00000', '10', '10', '84.5'],
  tenKm: ['10.000', 'ellipse', '0.60085', '10', null, null],
  escape: ['11.177', 'parabola', '1.00000', '10', null, null],
  thirteenKm: ['13.000', 'hyperbola', '1.70544', '10', null, null],
};

for (const vp of VIEWPORTS) {
  test.describe(`SIM-004 numeric panel at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    // SIM-004.9.
    test('has the rows with units, and the values of every speed', async ({ page }) => {
      await openSim(page);
      await expect(page.locator('[data-row]')).toHaveCount(ROWS.length);
      await expect(page.locator('[data-row] .label')).toHaveText(
        ROWS.map((row) => SK[`sim004.panel.${row}`]),
      );
      await expect(value(page, 'circular')).toHaveText('7.90');
      await expect(value(page, 'escape')).toHaveText('11.18');
      for (const row of ['speed', 'circular', 'escape']) {
        await expect(unit(page, row)).toHaveText(SK['sim004.unit.kmPerSecond']);
      }
      for (const preset of PRESETS) {
        await choose(page, preset);
        const [speed, type, eccentricity, perigee, apogee, period] = EXPECTED[preset];
        await expect(value(page, 'speed'), preset).toHaveText(speed);
        await expect(value(page, 'type'), preset).toHaveText(SK[`sim004.type.${type}`]);
        await expect(value(page, 'eccentricity'), preset).toHaveText(eccentricity);
        await expect(value(page, 'perigee'), preset).toHaveText(perigee ?? NONE());
        if (preset === 'tenKm') {
          await expect(value(page, 'apogee')).toHaveText(new RegExp(`^19${NNBSP}2\\d\\d$`));
          await expect(unit(page, 'apogee')).toHaveText(SK['sim004.unit.km']);
          await expect(value(page, 'period')).toHaveText(/^33\d\.\d$/);
          await expect(unit(page, 'period')).toHaveText(SK['units.minute']);
        } else {
          await expect(value(page, 'apogee'), preset).toHaveText(apogee ?? NONE());
          await expect(value(page, 'period'), preset).toHaveText(period ?? NONE());
        }
      }
    });

    test('nothing moves or resizes in any state', async ({ page }) => {
      await openSim(page);
      const measure = async () => {
        await page.evaluate(() => window.scrollTo(0, 0));
        const extra = await page.evaluate(() =>
          [...document.querySelectorAll('button, input, [data-testid="moon-note"], canvas')]
            .filter((e) => e.checkVisibility())
            .map((e) => e.getBoundingClientRect())
            .map((r) => [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 100) / 100)),
        );
        return { ...(await boxes(page)), extra };
      };
      const base = await measure();
      for (const preset of PRESETS) {
        await choose(page, preset);
        for (const share of [0, 0.5, 1]) {
          await scrubShare(page, share);
          expect(await measure(), `${preset} ${share}`).toEqual(base);
        }
      }
      await fireAll(page, 'car');
      expect(await measure(), 'all fired').toEqual(base);
      await tid(page, 'labels-switch').click();
      await tid(page, 'clear').click();
      expect(await measure(), 'cleared').toEqual(base);
      await tid(page, 'play-toggle').click();
      await page.waitForTimeout(200);
      expect(await measure(), 'running').toEqual(base);
    });
  });
}
