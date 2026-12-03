import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, boxes, tid } from './helpers.js';
import {
  CLEAR,
  DISRUPTED,
  BLOCKED,
  END,
  openSim,
  value,
  scrubTo,
  waitForPhase,
  holdSignalAt,
  at,
  SPEEDS,
  setSpeed,
} from './sim001-helpers.js';

const STATUSES = [
  'ready',
  'outbound',
  'inbound',
  'received',
  'disrupted',
  'blocked',
  'ignored',
  'ended',
];

for (const vp of VIEWPORTS) {
  test.describe(`SIM-001 numeric panel at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('nothing moves or resizes in any state', async ({ page }) => {
      await openSim(page);
      const base = await boxes(page);
      expect(Object.keys(base).length).toBeGreaterThan(20);
      // Boxes are relative to the window, and clicking may scroll it: measure from the top.
      const same = async (what) => {
        await page.evaluate(() => window.scrollTo(0, 0));
        expect(await boxes(page), what).toEqual(base);
      };
      for (const time of [DISRUPTED, BLOCKED, END, at(2000, 5, 28), CLEAR]) {
        await scrubTo(page, time);
        await same(`date ${time}`);
      }
      for (const preset of ['preset-nearest', 'preset-farthest']) {
        await tid(page, preset).click();
        await same(preset);
      }
      await tid(page, 'sun-switch').click();
      await same('sun effects off');
      await holdSignalAt(page, 0.5);
      await same('signal outbound');
      await tid(page, 'play-toggle').click();
      await waitForPhase(page, 'received');
      await same('received');
      await tid(page, 'reset').click();
      await tid(page, 'play-toggle').click();
      for (let i = 0; i < 4; i++) {
        await page.waitForTimeout(150);
        await same('running');
      }
    });

    test('moving the speed slider moves and resizes nothing', async ({ page }) => {
      await openSim(page);
      const base = await boxes(page);
      for (const days of SPEEDS) {
        await setSpeed(page, days);
        await page.evaluate(() => window.scrollTo(0, 0));
        expect(await boxes(page), `${days} d/s`).toEqual(base);
      }
    });

    test('orbits running at 100 d/s: date, panel and time scales stay put and fit', async ({
      page,
    }) => {
      await openSim(page);
      const measure = () =>
        page.evaluate(() => {
          window.scrollTo(0, 0);
          const rect = (e) => {
            const r = e.getBoundingClientRect();
            return [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 100) / 100);
          };
          const all = (selector) => [...document.querySelectorAll(selector)];
          const fixed = all(
            '[data-testid="speed"], [data-testid="speed-readout"], ' +
              '[data-testid="scrub-readout"], .timescale',
          ).map(rect);
          const clipped = all('[data-row] .value, .slider-readout .value, .timescale-text').filter(
            (e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1,
          ).length;
          return { fixed, clipped };
        });
      const base = { boxes: await boxes(page), ...(await measure()) };
      expect(base.fixed.length).toBe(5);
      await setSpeed(page, 100);
      await tid(page, 'play-toggle').click();
      const moment = () =>
        page.evaluate(() => ({
          time: window.sim001.clock.time,
          date: document.querySelector('[data-row="date"] .value').textContent,
        }));
      const seen = [await moment()];
      for (let i = 0; i < 8; i++) {
        await page.waitForTimeout(120);
        const now = await measure();
        expect(now.fixed).toEqual(base.fixed);
        expect(now.clipped).toBe(0);
        expect(await boxes(page)).toEqual(base.boxes);
        seen.push(await moment());
      }
      // The orbits were really moving while the page was measured.
      seen.slice(1).forEach((m, i) => expect(m.time).toBeGreaterThan(seen[i].time));
      expect(seen.at(-1).time - seen[0].time).toBeGreaterThan(40 * 86400);
      expect(new Set(seen.map((m) => m.date)).size).toBeGreaterThan(4);
    });

    test('the date readout reserves room to spare beyond the widest date of the window', async ({
      page,
    }) => {
      await openSim(page);
      // Digits are tabular, so a two-digit day with each month name covers every date.
      const dates = Array.from({ length: 12 }, (_, i) =>
        SK['date.long']
          .replace('{day}', '28')
          .replace('{month}', SK[`date.month.${i + 1}`])
          .replace('{year}', '2049'),
      );
      const spare = await page.evaluate((texts) => {
        const value = document.querySelector('[data-testid="scrub-readout"] .value');
        const widest = Math.max(
          ...texts.map((text) => {
            const probe = document.createElement('span');
            probe.textContent = text;
            probe.style.cssText = 'position: absolute; white-space: nowrap';
            value.append(probe);
            const { width } = probe.getBoundingClientRect();
            probe.remove();
            return width;
          }),
        );
        const style = getComputedStyle(value);
        return (parseFloat(style.minWidth) - widest) / parseFloat(style.fontSize);
      }, dates);
      expect(spare).toBeGreaterThan(0.3);
    });

    // This machine's font, and a wide one (Verdana, or DejaVu Sans where it stands in).
    for (const [name, family] of [
      ['the system font', null],
      ['a wide font', "Verdana, 'DejaVu Sans', sans-serif"],
    ]) {
      test(`the marker column keeps room to spare in ${name}`, async ({ page }) => {
        await openSim(page);
        if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
        const spare = await page.evaluate((text) => {
          const cell = document.querySelector('[data-testid="scale-orbital"] .timescale-active');
          const probe = document.createElement('span');
          probe.textContent = text;
          probe.style.cssText = 'position: absolute; white-space: nowrap';
          cell.append(probe);
          const { width } = probe.getBoundingClientRect();
          probe.remove();
          return (
            (cell.getBoundingClientRect().width - width) /
            parseFloat(getComputedStyle(cell).fontSize)
          );
        }, SK['sim001.timescale.active']);
        expect(spare).toBeGreaterThan(0.3);
      });
    }

    test('the time-scale statement never breaks a line between a value and its unit', async ({
      page,
    }) => {
      await openSim(page);
      // As narrow as can be: the text breaks at every place where it is allowed to.
      await page.addStyleTag({ content: '.timescale-box, .timescale-text { width: 1px; }' });
      for (const days of SPEEDS) {
        await setSpeed(page, days);
        const found = await page.evaluate(() => {
          const pairs = [];
          let lines = 0;
          for (const element of document.querySelectorAll('.timescale-text')) {
            const node = element.firstChild;
            const all = document.createRange();
            all.selectNodeContents(element);
            lines += all.getClientRects().length;
            for (const match of node.textContent.matchAll(/\d+\s+(?:min|s|d)(?!\p{L})/gu)) {
              const range = document.createRange();
              range.setStart(node, match.index);
              range.setEnd(node, match.index + match[0].length);
              const tops = new Set([...range.getClientRects()].map((r) => Math.round(r.top)));
              pairs.push({ text: match[0].replace(/\s+/g, ' '), lines: tops.size });
            }
          }
          return { pairs, lines };
        });
        expect(found.lines, 'the text did wrap').toBeGreaterThan(6);
        expect(found.pairs).toEqual(
          ['1 s', `${days} d`, '1 s', '11 min'].map((text) => ({ text, lines: 1 })),
        );
      }
    });

    test('a wider font may wrap the orbital line, but every speed takes the same room', async ({
      page,
    }) => {
      await openSim(page);
      // Make the cell just too narrow for the line at the fastest speed, as a wide font would.
      const width = await page.evaluate(
        (text) => {
          const probe = document.createElement('span');
          probe.textContent = text;
          probe.style.cssText = 'position: absolute; white-space: nowrap';
          document.querySelector('[data-testid="scale-orbital"]').append(probe);
          const { width: w } = probe.getBoundingClientRect();
          probe.remove();
          return w;
        },
        SK['sim001.timescale.orbital'].replace('{days}', '100'),
      );
      await page.addStyleTag({ content: `.timescale-box { width: ${width - 1}px; }` });
      const base = await boxes(page);
      const lines = () =>
        page
          .locator('[data-testid="scale-orbital"] .timescale-text')
          .evaluate((e) => e.parentElement.getBoundingClientRect().height);
      const height = await lines();
      expect(height).toBeGreaterThan(30);
      for (const days of SPEEDS) {
        await setSpeed(page, days);
        await page.evaluate(() => window.scrollTo(0, 0));
        expect(await boxes(page), `${days} d/s`).toEqual(base);
        expect(await lines()).toBe(height);
      }
    });

    test('the speed readout keeps room to spare beyond its widest value', async ({ page }) => {
      await openSim(page);
      await setSpeed(page, 100);
      // Fonts differ in the width of their digits, so a reservation that only just fits on
      // one machine lets the readout resize on another.
      const spare = await page.evaluate(() => {
        const value = document.querySelector('[data-testid="speed-readout"] .value');
        const range = document.createRange();
        range.selectNodeContents(value);
        const box = value.getBoundingClientRect().width;
        return (
          (box - range.getBoundingClientRect().width) / parseFloat(getComputedStyle(value).fontSize)
        );
      });
      expect(spare).toBeGreaterThan(0.3);
    });

    test('reduced motion: stepping a signal moves and resizes nothing', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      const base = await boxes(page);
      await tid(page, 'send').click();
      for (let i = 0; i < 8; i++) {
        await tid(page, 'step').click();
        await page.evaluate(() => window.scrollTo(0, 0));
        expect(await boxes(page), `step ${i + 1}`).toEqual(base);
      }
    });

    test('the date is one line; the status reserves just its longest text', async ({ page }) => {
      await openSim(page);
      const m = await page.evaluate(() => {
        const row = (name) => document.querySelector(`[data-row="${name}"]`);
        const height = (el) => el.getBoundingClientRect().height;
        const value = row('date').querySelector('.value');
        const label = row('date').querySelector('.label').getBoundingClientRect();
        const sizers = [...row('status').querySelectorAll('.sizer')];
        return {
          line: parseFloat(getComputedStyle(value).lineHeight),
          date: height(value),
          sameLine: Math.abs(label.top - value.getBoundingClientRect().top) < 2,
          reserved: sizers.map((s) => s.textContent),
          box: height(row('status').querySelector('.value-box')),
          tallest: Math.max(...sizers.map(height)),
        };
      });
      expect(m.date).toBeCloseTo(m.line, 0);
      expect(m.sameLine).toBe(true);
      expect(m.reserved).toEqual(STATUSES.map((s) => SK[`sim001.status.${s}`]));
      expect(Math.abs(m.box - m.tallest)).toBeLessThan(1);
      if (vp.width >= 768) expect(m.box).toBeCloseTo(m.line, 0);
    });

    test('the two notes share one area that holds both without moving anything', async ({
      page,
    }) => {
      await openSim(page);
      await scrubTo(page, DISRUPTED);
      await tid(page, 'sun-switch').click();
      await holdSignalAt(page, 0.5);
      const m = await page.evaluate(() => {
        const rect = (id) =>
          document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect();
        const area = document.querySelector('.notes').getBoundingClientRect();
        const link = rect('link-note');
        const glow = rect('glow-note');
        return {
          both: link.height > 0 && glow.height > 0,
          inside: glow.bottom <= area.bottom + 0.5 && link.top >= area.top - 0.5,
          gap: glow.top - link.bottom,
          spare: area.height - (link.height + glow.height),
        };
      });
      expect(m).toMatchObject({ both: true, inside: true });
      expect(m.gap).toBeLessThanOrEqual(8);
      // The reserved room is that of the longest pair of notes, with nothing to spare beyond it.
      expect(m.spare).toBeLessThanOrEqual(8);
    });

    test('the longest strings and extreme numbers fit their cells', async ({ page }) => {
      await openSim(page);
      const base = await boxes(page);
      for (const status of STATUSES) {
        await page.evaluate(
          (text) => window.sim001.panel.setText('status', text),
          SK[`sim001.status.${status}`],
        );
        await expect(value(page, 'status')).toHaveText(SK[`sim001.status.${status}`]);
        expect(await boxes(page), status).toEqual(base);
      }
      await page.evaluate((month) => {
        window.sim001.panel.setText('date', `28.\u00a0${month}\u00a02049`);
        window.sim001.panel.setValue('distance', 401.4);
        window.sim001.panel.setValue('roundTrip', 44.5);
      }, SK['date.month.9']);
      expect(await boxes(page)).toEqual(base);
      const overflow = await page.evaluate(
        () =>
          [...document.querySelectorAll('[data-row] .value')].filter(
            (e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1,
          ).length,
      );
      expect(overflow).toBe(0);
    });
  });
}
