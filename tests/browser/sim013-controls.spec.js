import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, setRange, tid } from './helpers.js';
import {
  INSTRUMENTS,
  STARS,
  choose,
  clock,
  measureWith,
  openSim,
  pictures,
  run,
  state,
  text,
  value,
} from './sim013-helpers.js';

const toggle = (page) => tid(page, 'play-toggle');
const waitForTime = (page, time) =>
  page.waitForFunction((t) => window.sim013.clock.time >= t, time, { timeout: 20000 });
const snapshot = async (page) => ({
  page: await page.evaluate(() => ({
    text: document.body.innerText,
    inputs: [...document.querySelectorAll('input')].map((e) => [e.value, e.checked]),
    pressed: [...document.querySelectorAll('[aria-pressed]')].map((e) =>
      e.getAttribute('aria-pressed'),
    ),
  })),
  pictures: await pictures(page),
});
/** Which limits are marked on the distance slider, and where, as shares of its track. */
const limits = (page) =>
  page.evaluate(() => {
    const track = document.querySelector('[data-testid="distance"]').getBoundingClientRect();
    return [...document.querySelectorAll('.limit')]
      .filter((e) => e.checkVisibility({ visibilityProperty: true }))
      .map((e) => {
        const tick = e.querySelector('.limit-tick').getBoundingClientRect();
        // The thumb of a range input is 16 px wide: its centre runs from 8 px to 8 px short.
        return [e.dataset.instrument, (tick.x + tick.width / 2 - track.x - 8) / (track.width - 16)];
      });
  });
const at = (parsecs) => Math.log10(parsecs / 1.3019706) / Math.log10(10000 / 1.3019706);

for (const vp of VIEWPORTS) {
  test.describe(`SIM-013 controls at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('start stopped on Proxima from the ground, and nothing moves', async ({ page }) => {
      await openSim(page);
      expect(await clock(page)).toMatchObject({ time: 3, state: 'stopped', end: 12 });
      expect(await state(page)).toMatchObject({
        preset: 'proxima',
        instrument: 'ground',
        allLimits: false,
        marks: false,
        second: null,
        magnification: 1,
      });
      await expect(tid(page, 'star-proxima')).toHaveAttribute('aria-pressed', 'true');
      await expect(tid(page, 'instrument-ground')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('[aria-pressed="true"]')).toHaveCount(2);
      await expect(tid(page, 'scrub-readout')).toHaveText(text('months', { months: '3.0' }));
      await expect(tid(page, 'distance-readout')).toContainText('1.30\u00a0pc');
      await expect(tid(page, 'latitude-readout')).toContainText('−44.8°');
      await expect(tid(page, 'latitude-readout')).toContainText(SK['sim013.shape.ellipse']);
      await expect(tid(page, 'second-distance')).toBeDisabled();
      await expect(tid(page, 'step')).toBeHidden();
      await expect(page.locator('[data-region="timescale"]')).toHaveText(
        text('timescale', { seconds: '12' }),
      );
      await page.waitForTimeout(300);
      expect((await clock(page)).time).toBe(3);
    });

    // SIM-013.2 and .13.
    test('runs through the year: play, pause, resume and reset', async ({ page }) => {
      await openSim(page);
      const first = await pictures(page);
      await toggle(page).click();
      await waitForTime(page, 4);
      await toggle(page).click();
      const paused = await clock(page);
      expect(paused.state).toBe('paused');
      await page.waitForTimeout(200);
      expect(await clock(page)).toEqual(paused);
      await expect(toggle(page)).toHaveText(SK['controls.resume']);
      const moved = await pictures(page);
      expect(moved[0]).not.toBe(first[0]);
      expect(moved[1]).not.toBe(first[1]);
      await toggle(page).click();
      await waitForTime(page, 5);
      await tid(page, 'reset').click();
      expect(await clock(page)).toMatchObject({ time: 3, state: 'stopped' });
    });

    // SIM-013.2: the position of the Earth by slider.
    test('the slider places the Earth in the year, and stops a running one', async ({ page }) => {
      await openSim(page);
      await tid(page, 'scrub').press('Home');
      expect((await state(page)).time).toBe(0);
      await tid(page, 'scrub').press('End');
      expect((await state(page)).time).toBe(12);
      await expect(toggle(page)).toBeDisabled();
      await tid(page, 'scrub').press('ArrowLeft');
      await expect(toggle(page)).toBeEnabled();
      await tid(page, 'scrub').press('Home');
      await toggle(page).click();
      await setRange(tid(page, 'scrub'), 9);
      expect(await clock(page)).toMatchObject({ time: 9, state: 'paused' });
    });

    // SIM-013.2: and by dragging it in the view from above.
    test('dragging in the view from above takes the Earth round', async ({ page }) => {
      await openSim(page);
      await tid(page, 'stage').scrollIntoViewIfNeeded();
      const box = await tid(page, 'stage').boundingBox();
      const { sun, orbit, earth } = await page.evaluate(() => window.sim013.layout().top);
      const on = (x, y) => [box.x + x, box.y + y];
      await page.mouse.move(...on(earth.x, earth.y));
      await page.mouse.down();
      await page.mouse.move(...on(sun.x, sun.y + orbit), { steps: 5 });
      expect((await state(page)).time).toBeCloseTo(6, 1);
      await page.mouse.move(...on(sun.x + orbit, sun.y), { steps: 5 });
      await page.mouse.up();
      expect((await state(page)).time).toBeCloseTo(9, 1);
      await page.mouse.move(...on(sun.x, sun.y - orbit), { steps: 3 });
      expect((await state(page)).time).toBeCloseTo(9, 1);
    });

    // SIM-013.4: the learner changes the shape of the path.
    test('the latitude makes the path a line, an ellipse or a circle', async ({ page }) => {
      await openSim(page);
      for (const [latitude, shape] of [
        [0, 'line'],
        [30, 'ellipse'],
        [90, 'circle'],
      ]) {
        await setRange(tid(page, 'latitude'), latitude);
        await expect(tid(page, 'latitude-readout')).toContainText(SK[`sim013.shape.${shape}`]);
        const size = await page.evaluate(() => {
          const { path } = window.sim013.layout().sky.stars[0];
          const span = (key) =>
            Math.max(...path.map((p) => p[key])) - Math.min(...path.map((p) => p[key]));
          return span('y') / span('x');
        });
        expect(size).toBeCloseTo(Math.sin((latitude * Math.PI) / 180), 3);
      }
      expect((await state(page)).preset).toBeNull();
    });

    // SIM-013.5 and .7: the distance, the shift that shrinks with it, the magnification.
    test('a farther star shifts less, and the magnification is stated', async ({ page }) => {
      await openSim(page);
      const note = tid(page, 'label-sky-magnification');
      const bar = tid(page, 'label-sky-scale');
      await expect(note).toHaveText(text('magnification', { factor: '1' }));
      await expect(bar).toHaveText('1″');
      await tid(page, 'distance').press('End');
      expect((await state(page)).parsecs).toBeCloseTo(10000, 6);
      await expect(note).toHaveText(text('magnification', { factor: '1\u202f000' }));
      await expect(bar).toHaveText('0.001″');
      await expect(value(page, 'parallax')).toHaveText('0.000100″');
      await tid(page, 'distance').press('Home');
      await expect(bar).toHaveText('1″');
      await expect(value(page, 'parallax')).toHaveText('0.768″');
      await choose(page, 'delCep');
      await expect(note).toHaveText(text('magnification', { factor: '100' }));
      await expect(bar).toHaveText('0.01″');
      expect((await state(page)).preset).toBe('delCep');
      await expect(tid(page, 'latitude-readout')).toContainText('°');
    });

    // SIM-013.6.
    test('a second star at another distance is shown beside the first', async ({ page }) => {
      await openSim(page);
      const alone = await pictures(page);
      await tid(page, 'second-switch').click();
      await expect(tid(page, 'second-distance')).toBeEnabled();
      await expect(tid(page, 'second-distance-readout')).toContainText('10.0\u00a0pc');
      await expect(tid(page, 'second-distance-readout')).toContainText('0.100″');
      await expect(tid(page, 'label-top-second')).toBeVisible();
      await expect(tid(page, 'label-sky-second')).toBeVisible();
      const both = await pictures(page);
      expect(both[0]).not.toBe(alone[0]);
      expect(both[1]).not.toBe(alone[1]);
      await tid(page, 'second-distance').press('Home');
      expect((await state(page)).second).toBeCloseTo(1.30197, 4);
      await tid(page, 'second-switch').click();
      expect(await pictures(page)).toEqual(alone);
    });

    // SIM-013.9.
    test('marks the two positions six months apart with the angle 2p', async ({ page }) => {
      await openSim(page);
      await expect(tid(page, 'label-top-angle')).toBeHidden();
      const before = await pictures(page);
      await tid(page, 'marks-switch').click();
      await expect(tid(page, 'label-top-angle')).toHaveText(SK['sim013.label.top.angle']);
      const after = await pictures(page);
      expect(after[0]).not.toBe(before[0]);
      expect(after[1]).not.toBe(before[1]);
    });

    // SIM-013.14.
    test('each instrument marks its limit on the slider; all four together', async ({ page }) => {
      await openSim(page);
      const expected = { ground: 87.7193, hipparcos: 103.0928, hubble: 2222.22, gaia: 3333.33 };
      for (const instrument of INSTRUMENTS) {
        await measureWith(page, instrument);
        await expect(tid(page, `instrument-${instrument}`)).toHaveAttribute('aria-pressed', 'true');
        const marked = await limits(page);
        expect(marked.map(([id]) => id)).toEqual([instrument]);
        expect(marked[0][1]).toBeCloseTo(at(expected[instrument]), 2);
      }
      await tid(page, 'all-limits').click();
      const all = await limits(page);
      expect(all.map(([id]) => id).sort()).toEqual([...INSTRUMENTS].sort());
      for (const [id, share] of all) expect(share, id).toBeCloseTo(at(expected[id]), 2);
    });

    // SIM-013.14: the uncertainty, to the scale of the shift, and the verdict in words.
    test('draws the uncertainty and says whether the distance can be measured', async ({
      page,
    }) => {
      await openSim(page);
      const sentence = tid(page, 'uncertainty');
      await expect(value(page, 'verdict')).toHaveText(SK['sim013.verdict.yes']);
      await expect(sentence).toHaveText(
        text('uncertainty.hidden', { instrument: SK['sim013.instrumentName.ground'] }),
      );
      await choose(page, 'rsPup');
      await expect(value(page, 'verdict')).toHaveText(SK['sim013.verdict.no']);
      await expect(sentence).toHaveText(
        text('uncertainty.drawn', { instrument: SK['sim013.instrumentName.ground'] }),
      );
      const ground = (await pictures(page))[1];
      await measureWith(page, 'gaia');
      await expect(value(page, 'verdict')).toHaveText(SK['sim013.verdict.yes']);
      expect((await pictures(page))[1]).not.toBe(ground);
      await run(page, 'setDistance', 3400);
      await expect(value(page, 'verdict')).toHaveText(SK['sim013.verdict.no']);
    });

    test('reset restores the initial state exactly', async ({ page }) => {
      await openSim(page);
      const initial = await snapshot(page);
      await choose(page, 'rsPup');
      await measureWith(page, 'gaia');
      await tid(page, 'all-limits').click();
      await tid(page, 'marks-switch').click();
      await tid(page, 'second-switch').click();
      await tid(page, 'second-distance').press('End');
      await tid(page, 'latitude').press('End');
      await tid(page, 'scrub').press('End');
      await tid(page, 'labels-switch').click();
      await tid(page, 'reset').click();
      expect(await snapshot(page)).toEqual(initial);
      expect(await clock(page)).toMatchObject({ time: 3, state: 'stopped' });
    });

    test('is operated by keyboard', async ({ page }) => {
      await openSim(page);
      await tid(page, 'reset').focus();
      const order = [
        'play-toggle',
        'scrub',
        'distance',
        ...STARS.map((s) => `star-${s}`),
        'star-source',
        ...INSTRUMENTS.map((i) => `instrument-${i}`),
        'all-limits',
        'labels-switch',
      ];
      for (const id of order) {
        await page.keyboard.press('Tab');
        await expect(tid(page, id)).toBeFocused();
        const ring = await tid(page, id).evaluate((e) => getComputedStyle(e).outlineStyle);
        expect(ring, id).not.toBe('none');
      }
      await tid(page, 'star-vega').press('Enter');
      expect((await state(page)).preset).toBe('vega');
      await tid(page, 'instrument-hubble').press('Space');
      expect((await state(page)).instrument).toBe('hubble');
      await tid(page, 'marks-switch').press('Space');
      expect((await state(page)).marks).toBe(true);
    });

    // SIM-013.13: the stepped mode.
    test('reduced motion: steps through the quarters of the year', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      await page.waitForTimeout(200);
      expect((await clock(page)).state).toBe('stopped');
      await expect(tid(page, 'step')).toHaveText(SK['sim013.step']);
      for (const time of [6, 9, 12]) {
        await tid(page, 'step').press('Enter');
        expect((await state(page)).time).toBe(time);
        expect((await clock(page)).state).not.toBe('running');
      }
      await expect(tid(page, 'step')).toBeDisabled();
    });
  });
}
