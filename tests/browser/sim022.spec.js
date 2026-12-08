import { test, expect } from '@playwright/test';
import { SUBPATH_BASE, VIEWPORTS, setRange, tid, watch } from './helpers.js';
import {
  FONTS,
  METHODS,
  MODULE,
  RUNGS,
  WHERE,
  ZOOM_SPAN,
  goView,
  openSim,
  overlaps,
  state,
  text,
  textBoxes,
  twoFrames,
  useFont,
} from './sim022-helpers.js';

for (const vp of VIEWPORTS) {
  test.describe(`SIM-022 at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const [font, family] of [
      ['system font', FONTS[0]],
      ['wide font', FONTS[1]],
    ]) {
      for (const view of ['ladder', 'where']) {
        test(`view ${view}, ${font}: fits the window without scrolling`, async ({ page }) => {
          test.skip(vp.width < 1024, 'narrow windows scroll by design');
          await openSim(page);
          await useFont(page, family);
          await goView(page, view);
          const bottom = await page.evaluate(
            (names) =>
              Math.max(
                ...names.map(
                  (n) =>
                    document.querySelector(`[data-region="${n}"]`).getBoundingClientRect().bottom,
                ),
              ),
            MODULE,
          );
          expect(bottom).toBeLessThanOrEqual(vp.height);
        });
      }

      test(`view where, ${font}: no label lies on another, also with the sliders moved`, async ({
        page,
      }) => {
        const problems = watch(page);
        await openSim(page);
        await useFont(page, family);
        await goView(page, 'where');
        const moves = [
          {},
          { radar: 20, parallax: 0.001 },
          { cepheids: 15, supernovae: 20, redshift: 12 },
        ];
        for (const move of moves) {
          for (const [rung, percent] of Object.entries(move)) {
            await setRange(tid(page, `slider-${rung}`), Math.log10(percent));
          }
          await twoFrames(page);
          const now = await textBoxes(page);
          expect(now.length).toBeGreaterThan(20);
          for (const [i, a] of now.entries()) {
            expect(a.x, `${a.id} inside, left`).toBeGreaterThanOrEqual(-0.5);
            expect(a.x + a.width, `${a.id} inside, right`).toBeLessThanOrEqual(a.stage.width + 0.5);
            expect(a.y, `${a.id} inside, top`).toBeGreaterThanOrEqual(-0.5);
            for (const b of now.slice(i + 1)) {
              expect(overlaps(a, b, 0.5), `${a.id} on ${b.id}`).toBe(false);
            }
          }
        }
        expect(problems).toEqual([]);
      });

      test(`view ladder, ${font}: no label lies on another, for each rung`, async ({ page }) => {
        await openSim(page);
        await useFont(page, family);
        for (const rung of RUNGS) {
          await tid(page, `rung-${rung}`).click();
          await twoFrames(page);
          const now = await textBoxes(page);
          for (const [i, a] of now.entries()) {
            expect(a.x, `${rung}: ${a.id} inside, left`).toBeGreaterThanOrEqual(-0.5);
            expect(a.x + a.width, `${rung}: ${a.id} inside, right`).toBeLessThanOrEqual(
              a.stage.width + 0.5,
            );
            for (const b of now.slice(i + 1)) {
              expect(overlaps(a, b, 0.5), `${rung}: ${a.id} on ${b.id}`).toBe(false);
            }
          }
        }
      });
    }

    test('the page does not scroll sideways', async ({ page }) => {
      await openSim(page);
      for (const view of ['ladder', 'where']) {
        await goView(page, view);
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        expect(wide, view).toBeLessThanOrEqual(0);
      }
    });
  });
}

test.describe('SIM-022 behaviour', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('starts on the ladder with Cepheids chosen, five rungs, further methods hidden', async ({
    page,
  }) => {
    const problems = watch(page);
    await openSim(page);
    const s = await state(page);
    expect([s.view, s.rung, s.further]).toEqual(['ladder', 'cepheids', false]);
    await expect(tid(page, 'view-ladder')).toHaveAttribute('aria-selected', 'true');
    for (const rung of RUNGS) await expect(tid(page, `rung-${rung}`)).toBeVisible();
    await expect(tid(page, 'rung-cepheids')).toHaveAttribute('aria-pressed', 'true');
    for (const method of METHODS) await expect(tid(page, `method-${method}`)).toBeHidden();
    await expect(tid(page, 'detail-title')).toHaveText(text('rung.cepheids'));
    expect(await page.evaluate(() => window.__textDrawn)).toBe(false);
    expect(problems).toEqual([]);
  });

  test('each rung shows its detail, its objects and the captions with sources', async ({
    page,
  }) => {
    await openSim(page);
    for (const rung of RUNGS) {
      await tid(page, `rung-${rung}`).click();
      await expect(tid(page, 'detail-title')).toHaveText(text(`rung.${rung}`));
      await expect(tid(page, 'axis-stage').locator('.pic')).not.toHaveCount(0);
      const items = tid(page, 'captions').locator('li');
      expect(await items.count()).toBeGreaterThanOrEqual(3);
      for (const link of await items.first().locator('a').all()) {
        expect(await link.getAttribute('href')).toMatch(/^https:\/\//);
      }
    }
  });

  test('the module links lead to the modules, and the others have no link', async ({ page }) => {
    await openSim(page);
    for (const [rung, href] of [
      ['radar', 'earth-mars-communication'],
      ['parallax', 'stellar-parallax'],
      ['cepheids', 'cepheids-and-distance'],
    ]) {
      await tid(page, `rung-${rung}`).click();
      await expect(tid(page, 'detail-link')).toHaveAttribute('href', `../${href}/`);
    }
    await tid(page, 'rung-supernovae').click();
    await expect(tid(page, 'detail-link')).toBeHidden();
  });

  test('the switch adds the further methods to the ladder itself, dashed, independent, each with its own detail', async ({
    page,
  }) => {
    await openSim(page);
    await tid(page, 'further-switch').check();
    const ladder = page.locator('#ladder');
    const order = await ladder
      .locator('[data-testid^="rung-"], [data-testid^="method-"]')
      .evaluateAll((all) => all.map((e) => e.dataset.testid));
    expect(order).toEqual(
      [...RUNGS, ...METHODS].map((id, i) => (i < 5 ? `rung-${id}` : `method-${id}`)),
    );
    for (const method of METHODS) {
      const button = tid(page, `method-${method}`);
      expect(await button.evaluate((e) => getComputedStyle(e).borderStyle)).toBe('dashed');
      await expect(button).toContainText(text('method.independent.short'));
      await button.click();
      await expect(tid(page, 'detail-title')).toHaveText(text(`method.${method}`));
      await expect(tid(page, 'method-source')).toHaveAttribute('href', /^https:\/\//);
    }
    // No calibration link stands before a further method.
    expect(await ladder.locator('.link-item').count()).toBe(4);
    await tid(page, 'further-switch').uncheck();
    await expect(tid(page, 'method-bao')).toBeHidden();
  });

  test('the second view lists the seven objects as bars and one edge bar', async ({ page }) => {
    const problems = watch(page);
    await openSim(page);
    await goView(page, 'where');
    for (const id of WHERE) await expect(tid(page, `bar-${id}`)).toBeVisible();
    await expect(tid(page, 'bar-edge')).toBeVisible();
    for (const id of WHERE) await expect(tid(page, `where-${id}`)).toContainText('%');
    expect(problems).toEqual([]);
  });

  test('bars, ranges and the edge follow the sliders', async ({ page }) => {
    await openSim(page, { reducedMotion: true });
    await goView(page, 'where');
    const width = (id) => tid(page, `bar-${id}`).evaluate((e) => e.getBoundingClientRect().width);
    const label = (id) => tid(page, `where-${id}`).innerText();
    const before = {
      andromeda: await width('andromeda'),
      jades: await width('jades'),
      edge: await width('edge'),
      sun: await width('sun'),
      text: await label('andromeda'),
    };
    await setRange(tid(page, 'slider-cepheids'), Math.log10(15));
    await twoFrames(page);
    expect(await width('andromeda')).toBeGreaterThan(before.andromeda * 3);
    expect(await label('andromeda')).not.toBe(before.text);
    expect(await label('andromeda')).toContain('15');
    expect(await width('sun')).toBeCloseTo(before.sun, 0);
    await setRange(tid(page, 'slider-redshift'), Math.log10(20));
    await twoFrames(page);
    expect(await width('jades')).toBeGreaterThan(before.jades * 3);
    expect(await width('edge')).toBeGreaterThan(before.edge * 3);
    await tid(page, 'sliders-reset').click();
    await twoFrames(page);
    expect(await width('andromeda')).toBeCloseTo(before.andromeda, 0);
    expect(await width('edge')).toBeCloseTo(before.edge, 0);
  });

  test('the sliders show their own and the accumulated uncertainty', async ({ page }) => {
    await openSim(page);
    await goView(page, 'where');
    await setRange(tid(page, 'slider-parallax'), Math.log10(3));
    await twoFrames(page);
    const s = await state(page);
    expect(s.sigmas[1]).toBeCloseTo(3, 1);
    expect(s.accumulated[2]).toBeGreaterThan(s.accumulated[1] - 1e-9);
    await expect(tid(page, 'slider-parallax')).toHaveAttribute('aria-valuetext', /3[.,]0/);
  });

  test('the reset returns the view, the rung and the sliders', async ({ page }) => {
    await openSim(page);
    await tid(page, 'rung-radar').click();
    await goView(page, 'where');
    await setRange(tid(page, 'slider-cepheids'), Math.log10(9));
    await tid(page, 'reset').click();
    const s = await state(page);
    expect([s.view, s.rung]).toEqual(['ladder', 'cepheids']);
    expect(s.sigmas[2]).toBeCloseTo(1, 6);
  });

  test('keyboard switches the views and chooses a rung', async ({ page }) => {
    await openSim(page);
    await tid(page, 'view-ladder').focus();
    await page.keyboard.press('ArrowRight');
    expect((await state(page)).view).toBe('where');
    await expect(tid(page, 'view-where')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    expect((await state(page)).view).toBe('ladder');
    await page.keyboard.press('End');
    expect((await state(page)).view).toBe('where');
    await page.keyboard.press('Home');
    await tid(page, 'rung-supernovae').focus();
    await page.keyboard.press('Enter');
    expect((await state(page)).rung).toBe('supernovae');
  });

  test('the crisis paragraph names both rates and the link opens the reserved page', async ({
    page,
  }) => {
    await openSim(page);
    const paragraph = await tid(page, 'crisis-text').innerText();
    expect(paragraph).toMatch(/73[.,]04/);
    expect(paragraph).toMatch(/67[.,]4/);
    await tid(page, 'crisis-link').click();
    await expect(page).toHaveURL(/crisis-in-cosmology\/$/);
    await expect(page.locator('[data-reserved="crisis-in-cosmology"]')).toBeVisible();
  });

  test('every picture loads, has a description, and the credits list names a licence or a drawing', async ({
    page,
  }) => {
    await openSim(page);
    await goView(page, 'where');
    const broken = await page.evaluate(() =>
      [...document.querySelectorAll('img')]
        .filter((i) => !i.complete || i.naturalWidth === 0 || !i.alt)
        .map((i) => i.src),
    );
    expect(broken).toEqual([]);
    const credits = await tid(page, 'pictures').locator('li').allInnerTexts();
    expect(credits.length).toBeGreaterThanOrEqual(15);
    for (const line of credits) expect(line.length).toBeGreaterThan(10);
  });

  test('units on the axes are abbreviations with their full meaning', async ({ page }) => {
    await openSim(page);
    await goView(page, 'where');
    const titles = await page.locator('.tick abbr').evaluateAll((all) => all.map((a) => a.title));
    expect(titles.length).toBeGreaterThan(3);
    expect(titles).toContain(text('unit.full.kly'));
    expect(titles).toContain(text('unit.full.ly'));
  });

  test('the bars do not move by transition when motion is reduced', async ({ page }) => {
    await openSim(page, { reducedMotion: true });
    await goView(page, 'where');
    expect(
      await tid(page, 'bar-andromeda').evaluate((e) => getComputedStyle(e).transitionDuration),
    ).toBe('0s');
  });

  test('works from a subpath without errors and loads its pictures', async ({ page }) => {
    const problems = watch(page);
    await openSim(page, { base: SUBPATH_BASE });
    await goView(page, 'where');
    expect(await page.evaluate(() => [...document.images].every((i) => i.naturalWidth > 0))).toBe(
      true,
    );
    expect(problems).toEqual([]);
  });

  test('the views are a proper tab list: roles, selected state, roving tab stop, labelled panels', async ({
    page,
  }) => {
    await openSim(page);
    const list = page.getByRole('tablist');
    await expect(list).toHaveCount(1);
    const tabs = list.getByRole('tab');
    await expect(tabs).toHaveCount(2);
    await expect(tabs.nth(0)).toHaveText(text('view.ladder'));
    await expect(tabs.nth(1)).toHaveText(text('view.where'));
    await expect(tabs.nth(0)).toHaveAttribute('tabindex', '0');
    await expect(tabs.nth(1)).toHaveAttribute('tabindex', '-1');
    for (const [i, id] of ['view-ladder', 'view-where'].entries()) {
      const controls = await tid(page, id).getAttribute('aria-controls');
      const panel = page.locator(`#${controls}`);
      await expect(panel).toHaveAttribute('role', 'tabpanel');
      await expect(panel).toHaveAttribute('aria-labelledby', await tabs.nth(i).getAttribute('id'));
    }
    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByRole('tabpanel')).toHaveCount(1);
    // The tabs stand above the picture, which has the whole width of the module.
    const t = await tabs.nth(0).boundingBox();
    const stage = await tid(page, 'stage').boundingBox();
    const module = await page.locator('.module').boundingBox();
    expect(t.y + t.height).toBeLessThanOrEqual(stage.y);
    expect(stage.width).toBeGreaterThan(module.width * 0.9);
  });

  test('the pictures are at least 72 px across at 1440, stand without a ring or a disc, and drawings carry a visible mark', async ({
    page,
  }) => {
    await openSim(page);
    for (const view of ['ladder', 'where']) {
      await goView(page, view);
      const pics = await page.locator('.pic').evaluateAll((all) =>
        all
          .filter((e) => e.checkVisibility())
          .map((e) => {
            const r = e.getBoundingClientRect();
            const img = e.querySelector('img');
            const cs = getComputedStyle(img);
            const bs = getComputedStyle(e);
            return {
              w: r.width,
              h: r.height,
              border: cs.borderTopWidth + bs.borderTopWidth,
              shadow: cs.boxShadow + bs.boxShadow,
              back: cs.backgroundColor + bs.backgroundColor,
              kind: e.dataset.kind,
              mark: e.querySelector('.mark')?.textContent ?? '',
              sharp: img.naturalWidth >= r.width * 2 || img.src.endsWith('.svg'),
            };
          }),
      );
      expect(pics.length).toBeGreaterThan(3);
      for (const p of pics) {
        expect(p.w, view).toBeGreaterThanOrEqual(72);
        expect(p.h, view).toBeGreaterThanOrEqual(72);
        expect(p.border).toBe('0px0px');
        expect(p.shadow).toBe('nonenone');
        expect(p.back).toBe('rgba(0, 0, 0, 0)rgba(0, 0, 0, 0)');
        expect(p.sharp).toBe(true);
        expect(p.mark).toBe(p.kind === 'drawing' ? text('pictures.mark') : '');
      }
    }
  });

  test('each object of the second view has an enlarged strip on a linear scale that follows the sliders', async ({
    page,
  }) => {
    await openSim(page, { reducedMotion: true });
    await goView(page, 'where');
    await expect(tid(page, 'zoom-note')).toContainText(text('where.zoom.note'));
    const fill = (id) =>
      tid(page, `zoom-${id}`)
        .locator('.fill')
        .evaluate((e) => e.getBoundingClientRect().width);
    const track = (id) => tid(page, `zoom-${id}`).evaluate((e) => e.getBoundingClientRect().width);
    for (const id of [...WHERE, 'edge']) await expect(tid(page, `zoom-${id}`)).toBeVisible();
    const before = await fill('andromeda');
    const whole = await track('andromeda');
    await setRange(tid(page, 'slider-cepheids'), Math.log10(10));
    await twoFrames(page);
    const mid = await fill('andromeda');
    expect(mid).toBeGreaterThan(before * 4);
    // The same span for every object: a share of the track is the same share of the span.
    const share = (await state(page)).where.objects.find((o) => o.id === 'andromeda').percent;
    expect(mid / whole).toBeCloseTo(share / ZOOM_SPAN, 2);
    await setRange(tid(page, 'slider-cepheids'), Math.log10(20));
    await twoFrames(page);
    expect(await fill('andromeda')).toBeLessThanOrEqual(whole + 0.5);
    await setRange(tid(page, 'slider-redshift'), Math.log10(1));
    await twoFrames(page);
    await tid(page, 'sliders-reset').click();
    await setRange(tid(page, 'slider-redshift'), Math.log10(1));
    await twoFrames(page);
    const small = await fill('edge');
    await setRange(tid(page, 'slider-redshift'), Math.log10(15));
    await twoFrames(page);
    expect(await fill('edge')).toBeGreaterThan(small * 4);
  });

  test('the ladder with all eight rungs fits the window, also with a wider font', async ({
    page,
  }) => {
    test.skip(!['1440', '1024'].includes(String(page.viewportSize().width)), 'wide windows only');
    await openSim(page);
    await tid(page, 'further-switch').check();
    for (const family of FONTS) {
      await useFont(page, family);
      await twoFrames(page);
      const bottom = await page.evaluate(
        (names) =>
          Math.max(
            ...names.map(
              (n) => document.querySelector(`[data-region="${n}"]`).getBoundingClientRect().bottom,
            ),
          ),
        MODULE,
      );
      const ladder = await page
        .locator('#ladder')
        .evaluate((e) => e.getBoundingClientRect().bottom);
      expect(Math.max(bottom, ladder), family ?? 'system').toBeLessThanOrEqual(
        page.viewportSize().height,
      );
    }
  });

  for (const [name, family] of [
    ['system font', FONTS[0]],
    ['wide font', FONTS[1]],
  ]) {
    test(`the last line of the edge label has room above the bottom of the picture, ${name}`, async ({
      page,
    }) => {
      await openSim(page);
      await useFont(page, family);
      await goView(page, 'where');
      const room = await page.evaluate(() => {
        const stage = document.querySelector('[data-testid="stage"]').getBoundingClientRect();
        const label = document.querySelector('[data-testid="edge-label"]');
        const range = document.createRange();
        range.selectNodeContents(label);
        return stage.bottom - range.getBoundingClientRect().bottom;
      });
      expect(room).toBeGreaterThanOrEqual(6);
    });
  }

  // SIM-022.5: an object farther than 1 Gly shows the redshift of its source beside its distance.
  const zPattern = (digits) =>
    new RegExp(String.raw`Gly\s*\(z\s*=\s*${digits.replace(',', '[.,]')}\)`);

  test('objects farther than 1 Gly show their published redshift, in both views', async ({
    page,
  }) => {
    await openSim(page);
    const Z = {
      quasar3c273: '0,158339',
      bullet: '0,296',
      abell370: '0,375',
      sn1997ff: '1,7',
      jades: '14,32',
    };
    await tid(page, 'rung-redshift').click();
    for (const id of ['quasar3c273', 'bullet', 'abell370', 'jades']) {
      await expect(tid(page, `object-${id}`)).toHaveText(zPattern(Z[id]));
    }
    await tid(page, 'rung-supernovae').click();
    await expect(tid(page, 'object-sn1997ff')).toHaveText(zPattern(Z.sn1997ff));
    await expect(tid(page, 'object-coma')).not.toContainText('(z');
    await expect(tid(page, 'object-sn1994d')).not.toContainText('(z');
    await goView(page, 'where');
    await expect(tid(page, 'where-quasar3c273')).toHaveText(zPattern(Z.quasar3c273));
    await expect(tid(page, 'where-jades')).toHaveText(zPattern(Z.jades));
    await expect(tid(page, 'where-proxima')).not.toContainText('(z');
  });

  test('the Bullet Cluster is named 1E 0657-56, with its other name on a second line', async ({
    page,
  }) => {
    await openSim(page);
    await tid(page, 'rung-redshift').click();
    const label = tid(page, 'object-bullet');
    await expect(label).toContainText('1E 0657-56');
    await expect(label).toContainText('(Bullet Cluster)');
    // The detail of the rung is laid out after the click (the tops read 0 until it is): poll.
    await expect
      .poll(() =>
        label.evaluate((e) => {
          const name = e.querySelector('.name');
          const alias = e.querySelector('.alias');
          const first = name?.getBoundingClientRect().top ?? -1;
          const second = alias?.getBoundingClientRect().top ?? -1;
          return first > 0 && second > first;
        }),
      )
      .toBe(true);
    await tid(page, 'rung-supernovae').click();
    await expect(tid(page, 'object-coma')).toContainText('kopa galaxií Coma');
    await tid(page, 'rung-redshift').click();
    await expect(tid(page, 'object-abell370')).toContainText('kopa galaxií Abell 370');
  });

  test('the examples: the Cepheid sentence links the module, the redshift rung gives two speeds', async ({
    page,
  }) => {
    await openSim(page);
    await tid(page, 'rung-cepheids').click();
    const example = tid(page, 'detail-example');
    await expect(example).toContainText('modul vzdialenosti');
    await expect(example.locator('a')).toHaveAttribute('href', '../cepheids-and-distance/');
    await tid(page, 'rung-redshift').click();
    await expect(example).toContainText('Abell 370 (z = 0.375)');
    await expect(example).toContainText('JADES-GS-z14-0 (z = 14.32)');
    await expect(example).not.toContainText('0.0233');
    await expect(example).toContainText('nie je c krát z');
    await expect(example).toContainText('čo je tretina rýchlosti svetla (0.34 c)');
    await expect(example).toContainText('čo je viac než dvojnásobok rýchlosti svetla (2.33 c)');
    await expect(example).toContainText('nie je v rozpore s teóriou relativity - rýchlosť vzniká');
    await expect(example).toContainText('Davis a Lineweaver 2004');
    await expect(page.locator('#detail-how')).toContainText('0.0233');
    await expect(page.locator('#sources')).toContainText('Davis');
    await expect(page.locator('#ladder-edge-value')).toContainText('H₀');
    await expect(page.locator('#ladder-edge-value')).toContainText('46.5 Gly');
  });
});
