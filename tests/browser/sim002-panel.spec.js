import { test, expect } from '@playwright/test';
import { VIEWPORTS, SK, boxes, tid } from './helpers.js';
import {
  DEFAULT,
  INSIDE,
  LAST,
  NONE,
  END,
  NBSP,
  SPEEDS,
  STATUSES,
  openSim,
  scrubTo,
  setSpeed,
  holdFlightAt,
  waitForPhase,
  windowText,
  at,
  phaseText,
} from './sim002-helpers.js';

const COMPARISON = ['time', 'phase', 'repeat'].flatMap((row) =>
  ['ideal', 'flight'].map((column) => `cmp-${row}-${column}`),
);

/** Boxes of the regions, panel rows, comparison cells and time-scale lines. */
async function measure(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const extra = await page.evaluate(
    (ids) =>
      [
        ...ids,
        'launch',
        'speed',
        'scrub-readout',
        'speed-readout',
        'scale-orbital',
        'scale-waiting',
      ]
        .map((id) => document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect())
        .map((r) => [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 100) / 100)),
    COMPARISON,
  );
  return { ...(await boxes(page)), extra };
}

/** The widest wordings of the row that says where Mars is (A20). */
const PHASE_TEXTS = () => [phaseText('ahead', 188), phaseText('behind', 188)];

/** How many em a reservation has to spare beyond the widest of some texts set inside it. */
const spareRoom = (page, selector, texts) =>
  page.evaluate(
    ([query, list]) => {
      const value = document.querySelector(query);
      const widest = Math.max(
        ...list.map((text) => {
          const probe = document.createElement('span');
          probe.textContent = text;
          probe.style.cssText = 'position: absolute; white-space: nowrap';
          value.append(probe);
          const { width } = probe.getBoundingClientRect();
          probe.remove();
          return width;
        }),
      );
      return (
        (value.getBoundingClientRect().width - widest) /
        parseFloat(getComputedStyle(value).fontSize)
      );
    },
    [selector, texts],
  );

const WINDOW_TEXTS = () => [
  windowText('opensIn', 888),
  windowText('closesIn', 888),
  SK['sim002.window.none'],
];

for (const vp of VIEWPORTS) {
  test.describe(`SIM-002 numeric panel at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('nothing moves or resizes in any state', async ({ page }) => {
      await openSim(page);
      const base = await measure(page);
      expect(Object.keys(base).length).toBeGreaterThan(30);
      const same = async (what) => expect(await measure(page), what).toEqual(base);
      for (const time of [INSIDE, NONE, END, at(2000, 9, 28), DEFAULT]) {
        await scrubTo(page, time);
        await same(`date ${time}`);
      }
      await tid(page, 'launch').click();
      await same('waiting');
      await tid(page, 'play-toggle').click();
      await same('waiting, paused');
      await tid(page, 'reset').click();
      for (const days of [0, 100, 300]) {
        await holdFlightAt(page, days);
        await same(`flight day ${days}`);
      }
      await holdFlightAt(page, 150, LAST);
      await same('the last window');
      await scrubTo(page, INSIDE);
      await setSpeed(page, 100);
      await tid(page, 'launch').click();
      for (let i = 0; i < 4; i++) {
        await page.waitForTimeout(150);
        await same('running');
      }
      await waitForPhase(page, 'arrived');
      await same('arrived');
      for (const days of SPEEDS) {
        await setSpeed(page, days);
        await same(`${days} d/s`);
      }
    });

    test('reduced motion: stepping moves and resizes nothing', async ({ page }) => {
      await openSim(page, { reducedMotion: true });
      const base = await measure(page);
      await tid(page, 'launch').click();
      for (let i = 0; i < 8; i++) {
        await tid(page, 'step').click();
        expect(await measure(page), `step ${i + 1}`).toEqual(base);
      }
    });

    // A21: the label of a missing value ends where the numbers of the column end.
    test('"no value" is aligned with the right edge of the numbers', async ({ page }) => {
      await openSim(page);
      const rows = ['elapsed', 'total', 'distance', 'oneWay', 'roundTrip'];
      const edges = () =>
        page.evaluate(
          (names) =>
            names.map((name) => {
              const range = document.createRange();
              range.selectNodeContents(document.querySelector(`[data-row="${name}"] .value`));
              return Math.round(range.getBoundingClientRect().right * 10) / 10;
            }),
          rows,
        );
      const missing = await edges();
      await holdFlightAt(page, 100);
      const numbers = await edges();
      expect(new Set(numbers).size).toBe(1);
      expect(missing).toEqual(numbers);
    });

    test('the longest strings and numbers fit their cells', async ({ page }) => {
      await openSim(page);
      const base = await measure(page);
      for (const status of STATUSES) {
        await page.evaluate(
          (text) => window.sim002.panel.setText('status', text),
          SK[`sim002.status.${status}`],
        );
        expect(await measure(page), status).toEqual(base);
      }
      for (const text of WINDOW_TEXTS()) {
        await page.evaluate((t) => window.sim002.panel.setText('window', t), text);
        expect(await measure(page), text).toEqual(base);
      }
      for (const text of PHASE_TEXTS()) {
        await page.evaluate((t) => window.sim002.panel.setText('phase', t), text);
        expect(await measure(page), text).toEqual(base);
      }
      await page.evaluate(() => {
        const p = window.sim002.panel;
        p.setValue('elapsed', 450);
        p.setValue('total', 450);
        p.setValue('distance', 401.4);
        p.setValue('oneWay', 22.3);
        p.setValue('roundTrip', 44.6);
      });
      expect(await measure(page)).toEqual(base);
      const overflow = await page.evaluate(
        () =>
          [...document.querySelectorAll('[data-row] .value, [data-testid^="cmp-"]')].filter(
            (e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1,
          ).length,
      );
      expect(overflow).toBe(0);
    });

    // A13: reservations that only just fit on one machine fail on another.
    for (const [name, family] of [
      ['the system font', null],
      ['a wide font', "Verdana, 'DejaVu Sans', sans-serif"],
    ]) {
      test(`reservations keep room to spare in ${name}`, async ({ page }) => {
        await openSim(page);
        if (family) await page.addStyleTag({ content: `:root { --font-body: ${family}; }` });
        const value = (row) => `[data-row="${row}"] .value`;
        expect(await spareRoom(page, value('window'), WINDOW_TEXTS()), 'window').toBeGreaterThan(
          0.3,
        );
        const statuses = STATUSES.map((s) => SK[`sim002.status.${s}`]);
        expect(await spareRoom(page, value('status'), statuses), 'status').toBeGreaterThan(0.3);
        expect(await spareRoom(page, value('phase'), PHASE_TEXTS()), 'phase').toBeGreaterThan(0.3);
        for (const [row, text] of [
          ['elapsed', '450'],
          ['total', '450'],
          ['elapsed', SK['panel.noValue']],
        ]) {
          expect(await spareRoom(page, value(row), [text]), row).toBeGreaterThan(0.3);
        }
        const cells = {
          time: `450${NBSP}${SK['units.day']}`,
          phase: `−180${SK['units.degree']}`,
          repeat: `888${NBSP}${SK['units.day']}`,
        };
        for (const [row, text] of Object.entries(cells)) {
          const spare = await spareRoom(page, `[data-testid="cmp-${row}-flight"]`, [
            text,
            SK['panel.noValue'],
          ]);
          expect(spare, row).toBeGreaterThan(0.3);
        }
        for (const [row, text] of Object.entries(cells)) {
          const spare = await spareRoom(page, `[data-testid="cmp-${row}-ideal"]`, [text]);
          expect(spare, `${row}, ideal column`).toBeGreaterThan(0.3);
        }
        const readout = await spareRoom(page, '[data-testid="scrub-readout"] .value', [
          `28.${NBSP}${SK['date.month.9']}${NBSP}2049`,
        ]);
        expect(readout, 'date readout').toBeGreaterThan(0.3);
      });
    }

    // A13 and A20: the text rows reserve the room of every text they may show.
    test('the text rows reserve room for their longest texts', async ({ page }) => {
      await openSim(page);
      const reserved = (row) =>
        page
          .locator(`[data-row="${row}"] .sizer`)
          .evaluateAll((all) => all.map((e) => e.textContent));
      expect(await reserved('window')).toEqual(WINDOW_TEXTS());
      expect(await reserved('phase')).toEqual(PHASE_TEXTS());
      expect(await reserved('status')).toEqual(STATUSES.map((s) => SK[`sim002.status.${s}`]));
    });

    test('the time-scale statement never breaks between a value and its unit', async ({ page }) => {
      await openSim(page);
      await page.addStyleTag({ content: '.timescale-box, .timescale-text { width: 1px; }' });
      const found = await page.evaluate(() => {
        const pairs = [];
        for (const element of document.querySelectorAll('.timescale-text')) {
          const node = element.firstChild;
          for (const match of node.textContent.matchAll(/\d+\s+(?:s|d)(?!\p{L})/gu)) {
            const range = document.createRange();
            range.setStart(node, match.index);
            range.setEnd(node, match.index + match[0].length);
            const tops = new Set([...range.getClientRects()].map((r) => Math.round(r.top)));
            pairs.push({ text: match[0].replace(/\s+/g, ' '), lines: tops.size });
          }
        }
        return pairs;
      });
      expect(found).toEqual(['1 s', '10 d', '1 s', '100 d'].map((text) => ({ text, lines: 1 })));
    });
  });
}
