// SIM-014, stage two, PL-4.7: in the ready state of every part, step and region no label stands on
// another, each stays inside its picture, and a repaint puts every label back on the same place.
import { test, expect } from '@playwright/test';
import { VIEWPORTS } from './helpers.js';
import { openSim } from './sim014-helpers.js';

/** The CI machine has wider fonts than a developer's: every state is also read with one. */
const WIDER = "Verdana, 'DejaVu Sans', sans-serif";
/** The same with the letters spaced a little, for margin: about 8 per cent wider again. */
const SPACING = '0.05em';

const STATES = [
  ['day circle', { part: 'day', step: 'circle' }],
  ['day half', { part: 'day', step: 'half' }],
  ['day quarter', { part: 'day', step: 'quarter' }],
  ['day phases', { part: 'day', step: 'phases' }],
  ['night', { part: 'night' }],
  ['region 1', { part: 'night', region: 'bowl' }],
  ['region 2', { part: 'night', region: 'mizar' }],
  ['region 2 enlarged', { part: 'night', region: 'mizar', level: 1 }],
  ['region 3', { part: 'night', region: 'pleiades' }],
  ['region 4', { part: 'night', region: 'lyrae' }],
  ['sizes', { part: 'sizes' }],
];

/** The boxes of the shown labels of the three layers, relative to their pictures. */
const readLabels = (page) =>
  page.evaluate(() => {
    const out = [];
    for (const [layer, canvas] of [
      ['#labels', 'stage'],
      ['#eye-labels', 'eyepiece'],
      ['#chart-labels', 'chart'],
    ]) {
      const stage = document.querySelector(`[data-testid="${canvas}"]`).getBoundingClientRect();
      if (stage.width === 0) continue;
      for (const element of document.querySelectorAll(`${layer} > span`)) {
        if (element.hidden || getComputedStyle(element).visibility === 'hidden') continue;
        const r = element.getBoundingClientRect();
        if (r.width === 0) continue;
        out.push({
          layer: canvas,
          id: element.dataset.testid,
          left: r.left - stage.left,
          top: r.top - stage.top,
          width: r.width,
          height: r.height,
          stageWidth: stage.width,
          stageHeight: stage.height,
        });
      }
    }
    return out;
  });

const crossing = (a, b) =>
  Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left) > 1 &&
  Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top) > 1;

/** What the night picture must keep wherever it has the width of a window of a computer. */
const NIGHT_KEPT = [
  'polaris',
  'polaris-note',
  'big-dipper',
  'little-dipper',
  'dubhe',
  'merak',
  'measure-megrez-dubhe',
  'measure-dubhe-merak',
  'ratio',
  'mizar-alcor',
  'lyra',
  'vega',
  'pleiades',
  'region-1',
  'region-2',
  'region-3',
  'region-4',
];

for (const vp of VIEWPORTS) {
  test.describe(`SIM-014 labels at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const [name, parameters, family] of STATES.flatMap((state) => [
      [...state, null],
      [state[0] + ', wider font', state[1], { font: WIDER, spacing: 'normal' }],
      [state[0] + ', widest font', state[1], { font: WIDER, spacing: SPACING }],
    ])) {
      test(`${name}: no label on another, all inside their picture, the same after a repaint`, async ({
        page,
      }) => {
        await openSim(page);
        if (family)
          await page.addStyleTag({
            content: `:root { --font-body: ${family.font}; } body { letter-spacing: ${family.spacing}; }`,
          });
        await page.evaluate((p) => window.sim014.renderFrame(p), parameters);
        await page.waitForTimeout(50);
        const first = await readLabels(page);
        expect(first.length, 'there are labels').toBeGreaterThan(2);
        const complaints = [];
        for (const l of first) {
          if (
            l.left < -0.5 ||
            l.top < -0.5 ||
            l.left + l.width > l.stageWidth + 0.5 ||
            l.top + l.height > l.stageHeight + 0.5
          ) {
            complaints.push(`${l.id} leaves its picture`);
          }
        }
        for (let i = 0; i < first.length; i++) {
          for (let j = i + 1; j < first.length; j++) {
            if (first[i].layer === first[j].layer && crossing(first[i], first[j])) {
              complaints.push(`${first[i].id} on ${first[j].id}`);
            }
          }
        }
        expect(complaints).toEqual([]);
        if (name === 'night' && !family && vp.width >= 1024) {
          const shown = first.map((l) => l.id);
          for (const id of NIGHT_KEPT) expect(shown, `${id} is kept`).toContain(`label-${id}`);
        }
        await page.evaluate((p) => window.sim014.renderFrame(p), parameters);
        await page.waitForTimeout(50);
        expect(await readLabels(page)).toEqual(first);
      });
    }
  });
}
