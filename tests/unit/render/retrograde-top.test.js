import { describe, it, expect } from 'vitest';
import {
  HALF_EXTENT,
  createProjection,
  topLayout,
  drawTopScene,
} from '../../../site/lib/render/retrograde-top-scene.js';
import { skyLayout } from '../../../site/lib/render/retrograde-sky-scene.js';
import { placeFixed, LABEL_GAP } from '../../../site/lib/render/fixed-label.js';
import {
  computeState,
  defaultIndex,
  oppositionList,
} from '../../../site/lib/core/retrograde-state.js';
import { generateStars } from '../../../site/lib/render/starfield.js';
import { AU, DAY } from '../_helpers/orbit.js';
import { recorder } from '../_helpers/recorder.js';

const SIZES = [358, 360, 430, 736];
const square = (size) => ({ width: size, height: size });
const state = (days, extra = {}) =>
  computeState({ index: defaultIndex(), offset: days * DAY, ...extra });
const layout = (days, extra, size = 430) => topLayout(state(days, extra), square(size));
/** Whether b lies on the ray from a through c. */
const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

const draw = (s, size = 430) => {
  const { ctx, log } = recorder();
  const stars = generateStars({ seed: 1, ...square(size), count: 20 });
  drawTopScene(ctx, s, square(size), stars);
  return log;
};

describe('top view: projection and scale', () => {
  it('north ecliptic pole up, the Sun in the centre, half the stage at 2 au', () => {
    expect(HALF_EXTENT).toBe(2 * AU);
    const p = createProjection(square(400));
    expect(p.toScreen([0, 0, 0])).toEqual({ x: 200, y: 200 });
    expect(p.toScreen([2 * AU, 0, 0]).x).toBeCloseTo(400, 9);
    expect(p.toScreen([0, 2 * AU, 0]).y).toBeCloseTo(0, 9);
  });

  it('planets and orbits are to scale and inside every stage, Sun and planets enlarged', () => {
    for (const size of SIZES) {
      for (const days of [0, 100, 200]) {
        const s = state(days);
        const l = topLayout(s, square(size));
        const p = createProjection(square(size));
        expect(l.earth).toMatchObject(p.toScreen(s.positions.earth));
        expect(l.mars).toMatchObject(p.toScreen(s.positions.mars));
        const all = [...(l.orbits?.earth ?? []), ...(l.orbits?.mars ?? [])];
        expect(all.length).toBeGreaterThan(600);
        for (const q of all) {
          expect(Math.min(q.x, q.y)).toBeGreaterThan(10);
          expect(Math.max(q.x, q.y)).toBeLessThan(size - 10);
        }
        expect(l.sun.radius).toBeGreaterThanOrEqual(6);
        expect(l.earth.radius).toBeGreaterThanOrEqual(4);
        expect(l.mars.radius).toBeGreaterThanOrEqual(4);
      }
    }
  });
});

describe('top view: lines of sight', () => {
  it('runs from the Earth through Mars to the edge of the stage', () => {
    for (const days of [0, 60, 100, 150, 200]) {
      const { earth, mars, sight } = layout(days);
      expect(sight.from).toEqual({ x: earth.x, y: earth.y });
      expect(Math.abs(cross(earth, mars, sight.to))).toBeLessThan(1e-6);
      expect(Math.hypot(sight.to.x - earth.x, sight.to.y - earth.y)).toBeGreaterThan(
        Math.hypot(mars.x - earth.x, mars.y - earth.y),
      );
      const edge = Math.min(sight.to.x, sight.to.y, 430 - sight.to.x, 430 - sight.to.y);
      expect(edge).toBeCloseTo(0, 6);
    }
  });

  it('keeps one line for each kept instant, only when the switch is on', () => {
    expect(layout(200).kept).toEqual([]);
    const s = state(200, { lines: true });
    const l = topLayout(s, square(430));
    expect(l.kept).toHaveLength(21);
    const p = createProjection(square(430));
    l.kept.forEach((line, i) => {
      expect(line.from).toEqual(p.toScreen(s.sightLines[i].earth));
      expect(Math.abs(cross(line.from, p.toScreen(s.sightLines[i].mars), line.to))).toBeLessThan(
        1e-6,
      );
    });
  });
});

describe('top view: the backward interval, marked on both orbits', () => {
  it('has no marked arc before the first stationary point', () => {
    expect(layout(30).arcs).toBe(null);
  });

  it('draws the arcs and the sky segment from the same samples; they cannot disagree', () => {
    for (const days of [75, 100, 130, 200]) {
      const s = state(days);
      const top = topLayout(s, square(430));
      const sky = skyLayout(s, { width: 573, height: 430 });
      const p = createProjection(square(430));
      expect(top.arcs?.earth).toEqual(s.backward?.track.map((q) => p.toScreen(q.earth)));
      expect(top.arcs?.mars).toEqual(s.backward?.track.map((q) => p.toScreen(q.mars)));
      expect(sky.backward.map((q) => q.time)).toEqual(s.backward?.track.map((q) => q.time));
      expect(top.arcs?.earth).toHaveLength(sky.backward.length);
    }
  });

  it('marks the reached instants on both orbits', () => {
    const s = state(200);
    const l = topLayout(s, square(430));
    const p = createProjection(square(430));
    expect(l.markers.map((m) => m.kind)).toEqual(['station1', 'opposition', 'station2']);
    l.markers.forEach((m, i) => {
      expect(m.earth).toEqual(p.toScreen(s.markers[i].earth));
      expect(m.mars).toEqual(p.toScreen(s.markers[i].mars));
    });
  });
});

describe('fixed labels (label rule)', () => {
  const size = { width: 40, height: 18 };

  it('places a label at one stated offset from its anchor', () => {
    const anchor = { x: 100, y: 200, radius: 6 };
    expect(placeFixed({ ...anchor, side: 'above' }, size)).toEqual({
      x: 80,
      y: 200 - 6 - LABEL_GAP - 18,
    });
    expect(placeFixed({ ...anchor, side: 'below' }, size)).toEqual({
      x: 80,
      y: 200 + 6 + LABEL_GAP,
    });
    expect(placeFixed({ ...anchor, side: 'left' }, size)).toEqual({
      x: 100 - 6 - LABEL_GAP - 40,
      y: 200 - 9,
    });
    expect(placeFixed({ ...anchor, side: 'right' }, size)).toEqual({
      x: 100 + 6 + LABEL_GAP,
      y: 200 - 9,
    });
    expect(placeFixed({ ...anchor, side: 'aboveEnd' }, size)).toEqual({
      x: 100 - 40 - LABEL_GAP,
      y: 200 - LABEL_GAP - 18,
    });
  });

  it('Sun and Earth below, Mars above, at a constant offset over a full run', () => {
    for (const width of SIZES) {
      const seen = new Map();
      for (let days = 0; days <= 200; days += 1) {
        const l = layout(days, {}, width);
        expect(l.labels.map((x) => x.name)).toEqual(['sun', 'earth', 'mars']);
        for (const label of l.labels) {
          const body = l[label.name];
          const at = placeFixed(label, size);
          const offset = `${(at.x - body.x).toFixed(6)} ${(at.y - body.y).toFixed(6)}`;
          seen.set(label.name, (seen.get(label.name) ?? new Set()).add(offset));
          // Inside the stage with no sliding at all.
          expect(at.x).toBeGreaterThanOrEqual(0);
          expect(at.y).toBeGreaterThanOrEqual(0);
          expect(at.x + size.width).toBeLessThanOrEqual(width);
          expect(at.y + size.height).toBeLessThanOrEqual(width);
        }
      }
      for (const [name, offsets] of seen) expect(offsets.size, name).toBe(1);
      expect(layout(0, {}, width).labels.map((x) => x.side)).toEqual(['below', 'below', 'above']);
    }
  });
});

describe('top view: in frame for every opposition', () => {
  it('keeps the orbits, the bodies and their labels inside the stage', () => {
    const strays = [];
    const box = { width: 40, height: 18 };
    oppositionList().forEach((_, index) => {
      for (const days of [0, 100, 200]) {
        const s = computeState({ index, offset: days * DAY });
        for (const size of [SIZES[0], SIZES[3]]) {
          const l = topLayout(s, square(size));
          const points = [...l.orbits.earth, ...l.orbits.mars, l.earth, l.mars];
          const corners = l.labels.flatMap((label) => {
            const at = placeFixed(label, box);
            return [at, { x: at.x + box.width, y: at.y + box.height }];
          });
          if (
            [...points, ...corners].some(
              (q) => !(q.x >= 0 && q.y >= 0 && q.x <= size && q.y <= size),
            )
          ) {
            strays.push(`${index} ${days} ${size}`);
          }
        }
      }
    });
    expect(strays).toEqual([]);
  }, 60000);
});

describe('top view: drawing', () => {
  it('same state, same calls, and never any text', () => {
    const s = state(130, { lines: true });
    const log = draw(s);
    expect(log.length).toBeGreaterThan(500);
    expect(draw(s)).toEqual(log);
    expect(log.filter(([name]) => /Text|font/.test(name))).toEqual([]);
  });

  it('paints the planets over the markers, so that a planet at a marked instant is seen', () => {
    const log = draw(state(200));
    const lastDiamond = log.map(([n]) => n).lastIndexOf('closePath');
    expect(lastDiamond).toBeGreaterThan(0);
    for (const colour of ['#69b4ee', '#e28d65']) {
      const disc = log.findLastIndex(([n, v]) => n === 'set fillStyle' && v === colour);
      expect(disc, colour).toBeGreaterThan(lastDiamond);
    }
  });

  it('draws the marked arcs dashed and thick, only once the motion turns backwards', () => {
    const dashes = (log) => log.filter(([n, v]) => n === 'setLineDash' && v.length > 0);
    expect(dashes(draw(state(30)))).toEqual([]);
    const log = draw(state(130));
    expect(dashes(log)).toHaveLength(1);
    expect(log.some(([n, v]) => n === 'set lineWidth' && v >= 4)).toBe(true);
  });
});
