import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, tid } from './helpers.js';
import { DAY, choose, openSim, ratio, scrubTo, state } from './sim007-helpers.js';

// Owner, 2026-12-06 (chore c10): the distance view is a map of three places.
for (const vp of VIEWPORTS) {
  test.describe(`SIM-007 map of three places at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('names the three places and the Sun on the picture, with its unit and its scale', async ({
      page,
    }) => {
      await openSim(page);
      for (const [id, key] of [
        ['milkyWay', 'label.milkyWay'],
        ['smc', 'label.smc'],
        ['andromeda', 'label.andromeda'],
        ['observer', 'label.observer'],
      ]) {
        await expect(tid(page, `label-space-${id}`)).toHaveText(SK[`sim007.${key}`]);
        await expect(tid(page, `label-space-${id}`)).toBeVisible();
      }
      await expect(page.locator('#map-unit')).toHaveText(SK['sim007.map.unit']);
      await expect(page.locator('#space-note')).toContainText('logaritmickej stupnici');
      await expect(page.locator('#space-note')).toContainText('nie fotografie');
    });

    test('puts B in a place by the control, and the slider agrees', async ({ page }) => {
      await openSim(page);
      const place = tid(page, 'place-b');
      await expect(place.locator('option')).toHaveText([
        SK['sim007.place.milkyWay'],
        SK['sim007.place.smc'],
        SK['sim007.place.andromeda'],
      ]);
      await place.selectOption('andromeda');
      expect((await state(page)).distanceB).toBe(765000);
      await expect(tid(page, 'distance-b-readout')).toHaveText(/^765\s?kpc$/);
      await expect(tid(page, 'distance-b')).toHaveValue(
        String(Math.round(1000 * Math.log10(765000))),
      );
      await place.selectOption('smc');
      expect((await state(page)).distanceB).toBe(62440);
      await expect(tid(page, 'distance-b-readout')).toHaveText(/^62\.4\s?kpc$/);
      // The other way: the slider moves B into Andromeda, and the control follows.
      await tid(page, 'distance-b').focus();
      await tid(page, 'distance-b').press('End');
      expect((await state(page)).places.b).toBe('andromeda');
      await expect(place).toHaveValue('andromeda');
      await tid(page, 'distance-b').press('Home');
      await expect(place).toHaveValue('milkyWay');
    });

    test('keeps A in the Milky Way: its slider stops at 20 kpc', async ({ page }) => {
      await openSim(page);
      await tid(page, 'distance-a').focus();
      await tid(page, 'distance-a').press('End');
      expect((await state(page)).distanceA).toBe(20000);
      await expect(tid(page, 'distance-a-readout')).toHaveText(/^20\.0\s?kpc$/);
    });

    test('has the presets of the Clouds, of Andromeda and of the star V1', async ({ page }) => {
      await openSim(page);
      await choose(page, 'smc');
      let s = await state(page);
      expect([s.periodA, s.periodB, s.distanceB, s.places.b]).toEqual([10, 10, 62440, 'smc']);
      await expect(tid(page, 'place-b')).toHaveValue('smc');
      await choose(page, 'andromeda');
      s = await state(page);
      expect([s.periodB, s.distanceB, s.places.b]).toEqual([10, 765000, 'andromeda']);
      await choose(page, 'v1');
      s = await state(page);
      expect([s.periodB, s.distanceB]).toEqual([31.4, 765000]);
      await expect(tid(page, 'preset').locator('option:checked')).toHaveText('Hubblova hviezda V1');
    });

    test('shows how many times fainter B in Andromeda is than A', async ({ page }) => {
      await openSim(page);
      await choose(page, 'andromeda');
      const s = await state(page);
      // The same period, 765 times as far: the flux falls by 765 squared.
      await expect(ratio(page, 'fainter')).toHaveText(/^585\s?000$/);
      expect(s.ratios.fainterBy).toBeCloseTo(765 ** 2, 3);
      await choose(page, 'equal');
      await expect(ratio(page, 'fainter')).toHaveText('1.00');
    });

    test('keeps B visible and pulsing in Andromeda, the values stated', async ({ page }) => {
      await openSim(page);
      await choose(page, 'andromeda');
      const levels = [];
      for (let i = 0; i <= 10; i++) {
        await scrubTo(page, (i / 10) * 10 * DAY);
        levels.push((await state(page)).stars.b.level);
      }
      // Measured: 0.259 faintest and 0.718 brightest at the sampling of the unit test.
      expect(Math.min(...levels)).toBeGreaterThanOrEqual(0.2);
      expect(Math.max(...levels)).toBeLessThanOrEqual(0.8);
      expect(Math.max(...levels) - Math.min(...levels)).toBeGreaterThan(0.35);
    });

    test('states each distance with its uncertainty and the sources, in the statement of content', async ({
      page,
    }) => {
      await openSim(page);
      const places = page.locator('#explain-places');
      await expect(places).toContainText('62.44');
      await expect(places).toContainText('765');
      await expect(places).toContainText('Graczyk');
      await expect(places).toContainText('ilustrácie');
      await expect(page.locator('#explain-hubble')).toContainText('V1');
      for (const href of ['2010.08754', '1110.3769', '1904.05721']) {
        await expect(page.locator(`#sources a[href$="${href}"]`)).toHaveCount(1);
      }
    });
  });
}

// Owner, 2026-12-06: the control of the place of B is wide enough for its longest option, also in
// the wider font; the wording is shortened, never clipped.
for (const vp of VIEWPORTS) {
  test.describe(`SIM-007 place control width at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const wide of [false, true]) {
      test(`holds its longest option whole${wide ? ' in the wider font' : ''}`, async ({
        page,
      }) => {
        await openSim(page);
        if (wide) {
          await page.addStyleTag({
            content: ":root { --font-body: Verdana, 'DejaVu Sans', sans-serif; }",
          });
        }
        const room = await page.evaluate(() => {
          const select = document.querySelector('[data-testid="place-b"]');
          const style = getComputedStyle(select);
          const ctx = document.createElement('canvas').getContext('2d');
          ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
          const widest = Math.max(
            ...[...select.options].map((option) => ctx.measureText(option.text).width),
          );
          const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
          // Room left for the text, less the arrow of the control (about 20 px).
          return { widest, room: select.clientWidth - padding - 20 };
        });
        expect(room.widest).toBeLessThanOrEqual(room.room);
      });
    }
  });
}
