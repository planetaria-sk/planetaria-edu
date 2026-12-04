// PL-4.7, chore c6: on every published simulation a label keeps one offset from the thing it
// names for the whole run, and stays inside the stage. The offsets below are those of the
// approved blueprint, written out here independently of the code that places the labels.
// SIM-003 is held to the same rule by sim003-page.spec.js, at both extremes of its sliders.
import { test, expect } from '@playwright/test';
import { VIEWPORTS } from './helpers.js';
import * as sim001 from './sim001-helpers.js';
import * as sim002 from './sim002-helpers.js';
import * as sim006 from './sim006-helpers.js';
import * as sim010 from './sim010-helpers.js';
import * as sim015 from './sim015-helpers.js';
import { LAUNCH_WINDOWS } from '../../site/lib/physics/launch-window-table.js';

/**
 * Gives the page `window.probe(canvas, label, anchor, side, rules)`: how a label lies against
 * its offset from the anchor and against the canvas, as a list of complaints. The label of the
 * Sun starts at the edge of the glow, without the gap of the other labels, so its offset is
 * given with a radius smaller by that gap.
 */
const installProbe = (page) =>
  page.evaluate(() => {
    const CORNER = {
      above: (a, w, h) => [a.x - w / 2, a.y - a.radius - 2 - h],
      below: (a, w) => [a.x - w / 2, a.y + a.radius + 2],
      left: (a, w, h) => [a.x - a.radius - 2 - w, a.y - h / 2],
      right: (a, w, h) => [a.x + a.radius + 2, a.y - h / 2],
      upperRight: (a, w, h) => [a.x + a.radius + 2, a.y - a.radius - h + 3],
      lowerRight: (a) => [a.x + a.radius + 2, a.y + a.radius],
      aboveEnd: (a, w, h) => [a.x - 2 - w, a.y - 2 - h],
    };
    window.probe = (canvas, id, anchor, side, { slides = false, framed = true } = {}) => {
      const stage = document.querySelector(`[data-testid="${canvas}"]`).getBoundingClientRect();
      const label = document.querySelector(`[data-testid="label-${id}"]`);
      if (label.hidden) return [`${id} is hidden`];
      const [w, h] = [label.offsetWidth, label.offsetHeight];
      let [x, y] = CORNER[side](anchor, w, h);
      // The safeguard: a label may slide along an edge of the stage to stay inside it.
      if (slides) {
        x = Math.min(Math.max(x, 2), stage.width - w - 2);
        y = Math.min(Math.max(y, 2), stage.height - h - 2);
      }
      const r = label.getBoundingClientRect();
      const [left, top] = [r.left - stage.left, r.top - stage.top];
      const complaints = [];
      if (Math.abs(left - x) > 0.75 || Math.abs(top - y) > 0.75) {
        complaints.push(`${id} off its place by ${(left - x).toFixed(1)}, ${(top - y).toFixed(1)}`);
      }
      const out = Math.max(
        -left,
        -top,
        left + r.width - stage.width,
        top + r.height - stage.height,
      );
      if (framed && out > 0.5) complaints.push(`${id} leaves the stage by ${out.toFixed(1)}`);
      return complaints;
    };
  });

const clean = { failures: [] };

for (const vp of VIEWPORTS) {
  test.describe(`fixed labels at ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('SIM-001 keeps every label at its blueprint offset', async ({ page }) => {
      test.slow();
      await sim001.openSim(page);
      await installProbe(page);
      const found = await page.evaluate(
        ([from, to, clear]) => {
          const { clock, session, layout } = window.sim001;
          const failures = [];
          let moments = 0;
          const look = (when) => {
            const { sun, earth, mars } = layout();
            moments++;
            for (const complaint of [
              ...window.probe('stage', 'sun', { ...sun, radius: sun.glowRadius - 2 }, 'below', {
                slides: true,
              }),
              ...window.probe('stage', 'earth', earth, 'upperRight', { slides: true }),
              ...window.probe('stage', 'mars', mars, 'lowerRight', { slides: true }),
            ]) {
              failures.push(`${when}: ${complaint}`);
            }
          };
          for (const speed of [10, 100]) {
            session.reset();
            session.setOrbitalSpeed(speed);
            look(`ready at ${speed}`);
            for (let t = from; t < to; t += 10 * 86400) {
              session.scrub(t);
              look(`date ${t}`);
            }
            session.scrub(to);
            look('last date');
            session.scrub(clear);
            session.send();
            clock.pause();
            const { signal, oneWay } = session.getState();
            for (let k = 0; k <= 8; k++) {
              clock.seek(signal.departure + (k / 4) * oneWay);
              look(`signal ${k}`);
            }
          }
          return { moments, failures: failures.slice(0, 5) };
        },
        [sim001.at(2000, 1, 1), sim001.END, sim001.CLEAR],
      );
      expect(found.moments).toBeGreaterThan(3600);
      expect(found).toMatchObject(clean);
    });

    test('SIM-002 keeps every label at its blueprint offset', async ({ page }) => {
      test.slow();
      await sim002.openSim(page);
      await installProbe(page);
      const found = await page.evaluate(
        ([from, to, windows]) => {
          const { clock, session, layout } = window.sim002;
          const failures = [];
          let moments = 0;
          let flying = 0;
          const look = (when) => {
            const { sun, earth, mars, ship } = layout();
            moments++;
            const complaints = [
              ...window.probe('stage', 'sun', { ...sun, radius: sun.glowRadius - 2 }, 'below', {
                slides: true,
              }),
              ...window.probe('stage', 'earth', earth, 'upperRight', { slides: true }),
              ...window.probe('stage', 'mars', mars, 'upperRight', { slides: true }),
            ];
            if (ship) {
              flying++;
              complaints.push(
                ...window.probe('stage', 'ship', ship, 'lowerRight', { slides: true }),
              );
            }
            for (const complaint of complaints) failures.push(`${when}: ${complaint}`);
          };
          for (const speed of [10, 100]) {
            session.reset();
            session.setOrbitalSpeed(speed);
            look(`ready at ${speed}`);
            for (let t = from; t < to; t += 20 * 86400) {
              session.scrub(t);
              look(`date ${t}`);
            }
            session.scrub(to);
            look('last date');
          }
          for (const { opens, closes } of windows) {
            for (const departure of [opens, (opens + closes) / 2, closes]) {
              session.reset();
              session.scrub(departure);
              session.launch();
              clock.pause();
              const { time, total } = session.getState();
              for (let after = 0; after < total; after += 6 * 86400) {
                session.scrub(time + after);
                look(`flight ${departure} + ${after}`);
              }
              session.scrub(time + total);
              look(`arrival ${departure}`);
            }
          }
          return { moments, flying, failures: failures.slice(0, 5) };
        },
        [
          sim002.at(2000, 1, 1),
          sim002.END,
          LAUNCH_WINDOWS.map(({ opens, closes }) => ({ opens, closes })),
        ],
      );
      expect(found.moments).toBeGreaterThan(3000);
      expect(found.flying).toBeGreaterThan(2000);
      expect(found).toMatchObject(clean);
    });

    test('SIM-006 keeps every label in one place', async ({ page }) => {
      await sim006.openSim(page);
      const found = await page.evaluate(() => {
        const first = {};
        const failures = [];
        for (let k = 0; k <= 200; k++) {
          window.sim006.renderFrame({ progress: k / 200 }, 0, 60);
          for (const id of ['stage', 'stage-telescope']) {
            const canvas = document.querySelector(`[data-testid="${id}"]`);
            const stage = canvas.getBoundingClientRect();
            for (const label of canvas.parentElement.querySelectorAll('.body-label')) {
              if (label.hidden) continue;
              const name = label.dataset.testid;
              const r = label.getBoundingClientRect();
              const at = [r.left - stage.left, r.top - stage.top];
              first[name] ??= at;
              if (Math.hypot(at[0] - first[name][0], at[1] - first[name][1]) > 0.1) {
                failures.push(`${k}: ${name} moved`);
              }
              if (
                at[0] < -0.5 ||
                at[1] < -0.5 ||
                r.right > stage.right + 0.5 ||
                r.bottom > stage.bottom + 0.5
              ) {
                failures.push(`${k}: ${name} leaves the stage`);
              }
            }
          }
        }
        return { labels: Object.keys(first).length, failures: failures.slice(0, 5) };
      });
      expect(found).toEqual({ labels: 10, failures: [] });
    });

    // The names of Jupiter and Saturn are clipped with their planet at the edge of the sky view
    // (amendment A4 of chore c6, A15 of epic E2.7). Saturn is not in the field of the default
    // opposition; the sixth of the list has it. The anchors are the things named, as the layouts
    // give them, not the list the page places its labels from.
    test('SIM-010 keeps every label at its offset and in its view', async ({ page }) => {
      test.slow();
      await sim010.openSim(page);
      await installProbe(page);
      const found = await page.evaluate((day) => {
        const standard = document.querySelector('[data-testid="opposition"]').selectedIndex;
        const failures = [];
        const seen = new Set();
        for (const index of [standard, 5]) {
          for (let d = 0; d <= 200; d++) {
            window.sim010.renderFrame({ index, offset: d * day }, 0, 60);
            const top = window.sim010.topLayout();
            const sky = window.sim010.skyLayout();
            const width = document
              .querySelector('[data-testid="sky"]')
              .getBoundingClientRect().width;
            const marker = Object.fromEntries(sky.markers.map((m) => [m.kind, m]));
            const named = [
              ['stage', 'sun', top.sun, 'below'],
              ['stage', 'earth', top.earth, 'below'],
              ['stage', 'mars', top.mars, 'above'],
              ['sky', 'sky-mars', sky.mars, 'below'],
              ['sky', 'station1', marker.station1, 'left'],
              ['sky', 'opposition', marker.opposition, 'above'],
              ['sky', 'station2', marker.station2, 'right'],
              ...sky.planets.map((planet) => ['sky', planet.name, planet, 'below']),
            ];
            const line = document.querySelector('[data-testid="label-ecliptic"]');
            if (!line.hidden) {
              named.push([
                'sky',
                'ecliptic',
                { x: width, y: sky.ecliptic.y, radius: 0 },
                'aboveEnd',
              ]);
            }
            for (const [canvas, name, anchor, side] of named) {
              if (!anchor) continue;
              seen.add(name);
              const framed = name !== 'jupiter' && name !== 'saturn';
              for (const complaint of window.probe(canvas, name, anchor, side, { framed })) {
                failures.push(`${index} day ${d}: ${complaint}`);
              }
            }
          }
        }
        return { seen: seen.size, failures: failures.slice(0, 5) };
      }, sim010.DAY);
      expect(found).toEqual({ seen: 10, failures: [] });
    });

    test('SIM-015 keeps every number in one place', async ({ page }) => {
      test.slow();
      await sim015.openSim(page);
      const found = await page.evaluate((count) => {
        const box = (id) => document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect();
        const slots = {};
        const failures = [];
        let rectangles = 0;
        let filled = 0;
        const page = document.documentElement;
        for (const step of ['find', 'save']) {
          for (let n = 0; n <= 600; n += 3) {
            window.sim015.renderFrame({ step }, n, 60);
            for (let i = 1; i <= count; i++) {
              const tag = document.querySelector(`[data-testid="tag-${i}"]`);
              if (tag.hidden) continue;
              rectangles++;
              const [t, r] = [tag.getBoundingClientRect(), box(`rect-${i}`)];
              if (Math.abs(t.right - r.right) > 0.5 || Math.abs(t.bottom - r.top) > 0.5) {
                failures.push(`${step} ${n}: number ${i} left the corner of its rectangle`);
              }
              // A number may reach past the picture (chore c7, A5), never out of the window.
              if (
                t.left < 0 ||
                t.right > page.clientWidth ||
                t.top + window.scrollY < 0 ||
                t.bottom + window.scrollY > page.scrollHeight
              ) {
                failures.push(`${step} ${n}: number ${i} leaves the window`);
              }
            }
            for (const [i, number] of [...document.querySelectorAll('.slot .number')].entries()) {
              if (number.hidden) continue;
              filled++;
              const [a, b] = [number.getBoundingClientRect(), number.parentElement];
              const slot = b.getBoundingClientRect();
              const at = [a.left - slot.left, a.top - slot.top];
              slots[i] ??= at;
              if (Math.hypot(at[0] - slots[i][0], at[1] - slots[i][1]) > 0.1) {
                failures.push(`${step} ${n}: number of slot ${i + 1} moved`);
              }
            }
          }
        }
        return {
          rectangles,
          filled,
          slots: Object.keys(slots).length,
          failures: failures.slice(0, 5),
        };
      }, sim015.SHOWN);
      expect(found.rectangles).toBeGreaterThan(2000);
      expect(found.filled).toBeGreaterThan(500);
      expect(found).toMatchObject({ slots: sim015.SHOWN, failures: [] });
    });
  });
}
