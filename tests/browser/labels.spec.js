import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, boxes, tid } from './helpers.js';
import { SIMS, labelsSwitch, shownLabels } from './labels-helpers.js';

// PL-4.6, amendment A18: every simulation has a switch that shows or hides the stage labels.
for (const sim of SIMS) {
  for (const vp of VIEWPORTS) {
    test.describe(`${sim.name} label switch at ${vp.name}`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      /** Everything the switch must leave alone. */
      const untouched = (page) =>
        page.evaluate((name) => {
          const { clock, session } = window[name];
          return {
            state: session.getState(),
            clock: [clock.time, clock.state],
            panel: [...document.querySelectorAll('[data-row]')].map((e) => e.innerText),
            canvas: document.querySelector('[data-testid="stage"]').toDataURL(),
          };
        }, sim.global);

      test('is one labelled switch, on by default, with the labels shown', async ({ page }) => {
        await sim.open(page);
        const control = page.getByRole('switch', { name: SK['controls.labels'], exact: true });
        await expect(control).toHaveCount(1);
        await expect(control).toBeChecked();
        await expect(control).toHaveAttribute('data-testid', 'labels-switch');
        expect(await shownLabels(page)).toBeGreaterThanOrEqual(sim.atStart ?? 3);
      });

      test('hides and shows the labels and changes nothing else', async ({ page }) => {
        await sim.open(page);
        await sim.busy(page);
        const labels = await shownLabels(page);
        const before = await untouched(page);
        const places = await boxes(page);
        await labelsSwitch(page).click();
        expect(await shownLabels(page)).toBe(0);
        expect(await untouched(page)).toEqual(before);
        await page.evaluate(() => window.scrollTo(0, 0));
        expect(await boxes(page)).toEqual(places);
        await labelsSwitch(page).click();
        expect(await shownLabels(page)).toBe(labels);
        expect(await untouched(page)).toEqual(before);
      });

      test('stays off while time runs, until reset turns it on again', async ({ page }) => {
        await sim.open(page);
        const initial = await page.evaluate(() => document.body.innerText);
        await labelsSwitch(page).click();
        if (!sim.start) await sim.busy(page);
        await tid(page, sim.start ?? 'play-toggle').click();
        await page.waitForTimeout(150);
        await expect(labelsSwitch(page)).not.toBeChecked();
        expect(await shownLabels(page)).toBe(0);
        await tid(page, 'reset').click();
        await expect(labelsSwitch(page)).toBeChecked();
        expect(await shownLabels(page)).toBeGreaterThanOrEqual(sim.atStart ?? 3);
        expect(await page.evaluate(() => document.body.innerText)).toBe(initial);
      });

      test('is reached and operated by keyboard, after the other controls', async ({ page }) => {
        await sim.open(page);
        if (sim.atStart === 0) await sim.busy(page);
        await tid(page, sim.after).focus();
        await page.keyboard.press('Tab');
        await expect(labelsSwitch(page)).toBeFocused();
        const ring = await labelsSwitch(page).evaluate((e) => getComputedStyle(e).outlineStyle);
        expect(ring).not.toBe('none');
        await page.keyboard.press('Space');
        await expect(labelsSwitch(page)).not.toBeChecked();
        expect(await shownLabels(page)).toBe(0);
        await page.keyboard.press('Space');
        await expect(labelsSwitch(page)).toBeChecked();
      });

      test('leaves the page without scrolling on the wide windows, also in a wide font', async ({
        page,
      }) => {
        test.skip(vp.width < 1024, 'narrow windows scroll by design');
        await sim.open(page);
        await expect(labelsSwitch(page)).toBeVisible();
        for (const family of [null, "Verdana, 'DejaVu Sans', sans-serif"]) {
          if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
          const bottom = await page.evaluate((names) => {
            if (!names) return document.documentElement.scrollHeight;
            return Math.max(
              ...names.map(
                (n) =>
                  document.querySelector(`[data-region="${n}"]`).getBoundingClientRect().bottom,
              ),
            );
          }, sim.module);
          expect(bottom, family ?? 'system font').toBeLessThanOrEqual(vp.height);
        }
      });
    });
  }

  // PL-5.2: whether the labels show is a parameter of a frame.
  test(`${sim.name} frames without labels are identical from run to run`, async ({
    browser,
    baseURL,
  }) => {
    const [parameters, n] = sim.frame;
    const runs = [];
    for (let run = 0; run < 2; run++) {
      const context = await browser.newContext({ baseURL, viewport: { width: 1024, height: 768 } });
      const page = await context.newPage();
      await sim.open(page);
      // A different history, including the other position of the switch, must not matter.
      if (run === 1) await labelsSwitch(page).click();
      const render = async (extra) => {
        const state = await page.evaluate(
          ([name, p, frame]) => window[name].renderFrame(p, frame, 60),
          [sim.global, { ...parameters, ...extra }, n],
        );
        return {
          state,
          canvas: await tid(page, 'stage').evaluate((c) => c.toDataURL()),
          picture: (await page.locator('[data-region="stage"]').screenshot()).toString('base64'),
          labels: await shownLabels(page),
          checked: await labelsSwitch(page).isChecked(),
        };
      };
      runs.push({ off: await render({ labels: false }), on: await render({}) });
      await context.close();
    }
    const [first, second] = runs;
    expect(second).toEqual(first);
    expect(first.off).toMatchObject({ labels: 0, checked: false });
    expect(first.on.labels).toBeGreaterThanOrEqual(3);
    expect(first.on.checked).toBe(true);
    expect(first.off.state).toEqual(first.on.state);
    expect(first.off.canvas).toBe(first.on.canvas);
    expect(first.off.picture).not.toBe(first.on.picture);
  });
}
