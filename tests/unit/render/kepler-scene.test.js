import { describe, it, expect } from 'vitest';
import {
  COMPARISON_VIEW,
  RECTANGLE_WIDTH,
  comparisonLayout,
  drawComparison,
  drawScene,
  sceneLayout,
  stageLabels,
} from '../../../site/lib/render/kepler-scene.js';
import { PERIOD, computeState } from '../../../site/lib/core/kepler-state.js';
import { generateStars } from '../../../site/lib/render/starfield.js';
import { morphToRectangle } from '../../../site/lib/physics/area-morph.js';
import { AU, DAY } from '../_helpers/orbit.js';

const STAGES = [366, 468, 600].map((n) => ({ width: n, height: n }));
const SIZE = STAGES[2];
const VIEW = { width: 320, height: 280 };
const END = () => computeState({ time: PERIOD });
const EMPTY = { sectors: { a: {}, b: {} }, a: {}, b: {}, sun: {}, planet: {}, position: {} };

/** A canvas context that records every call and every property written to it. */
function recorder() {
  const log = [];
  const ctx = new Proxy(
    {},
    {
      get: (_target, name) =>
        name === 'createRadialGradient'
          ? (...args) => {
              log.push([name, ...args]);
              return { addColorStop: (...a) => log.push(['addColorStop', ...a]) };
            }
          : (...args) => log.push([name, ...args]),
      set: (_target, name, value) => {
        log.push([`set ${String(name)}`, typeof value === 'object' ? 'gradient' : value]);
        return true;
      },
    },
  );
  return { ctx, log };
}

/** Every filled path of a log with the opacity it was filled at. */
function fills(log) {
  const found = [];
  let alpha = 1;
  let path = [];
  for (const [name, ...args] of log) {
    if (name === 'set globalAlpha') alpha = args[0];
    else if (name === 'beginPath') path = [];
    else if (name === 'moveTo' || name === 'lineTo') path.push({ x: args[0], y: args[1] });
    else if (name === 'fill') found.push({ alpha, path });
  }
  return found;
}

/** Every stroked path of a log with the opacity it was drawn at. */
function strokesOf(log) {
  const found = [];
  let alpha = 1;
  let path = [];
  for (const [name, ...args] of log) {
    if (name === 'set globalAlpha') alpha = args[0];
    else if (name === 'beginPath') path = [];
    else if (name === 'moveTo' || name === 'lineTo') path.push({ x: args[0], y: args[1] });
    else if (name === 'stroke') found.push({ alpha, path });
  }
  return found;
}

const filled = (log, points) =>
  fills(log).filter(
    (f) =>
      f.path.length === points.length &&
      f.path.every((p, i) => p.x === points[i].x && p.y === points[i].y),
  );

const corners = ({ x, y, width, height }) => [
  { x, y },
  { x: x + width, y },
  { x: x + width, y: y + height },
  { x, y: y + height },
];

function polygonArea(points) {
  let twice = 0;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    twice += p.x * q.y - p.y * q.x;
  });
  return Math.abs(twice / 2);
}

describe('stage', () => {
  it('has the Sun at the focus and the planet where the model puts it', () => {
    const state = computeState({ time: 100 * DAY });
    const layout = sceneLayout(state, SIZE);
    const ppm = layout?.pixelsPerMetre;
    // The ellipse is centred on the stage, so the focus lies a e to the right of the middle.
    expect(layout?.sun.x).toBeCloseTo(300 + 0.5 * AU * ppm, 9);
    expect(layout?.sun.y).toBeCloseTo(300, 9);
    expect(layout?.planet.x).toBeCloseTo(layout.sun.x + state.position.x * ppm, 9);
    expect(layout?.planet.y).toBeCloseTo(layout.sun.y - state.position.y * ppm, 9);
  });

  it('keeps one scale at every eccentricity', () => {
    const at = (eccentricity) =>
      sceneLayout(computeState({ time: 0, eccentricity }), SIZE)?.pixelsPerMetre ?? 0;
    expect(at(0)).toBeGreaterThan(0);
    expect(at(0.8)).toBe(at(0));
  });

  it('draws the swept part of a sector from the boundary of the model', () => {
    const state = computeState({ time: PERIOD / 4 }) ?? EMPTY;
    const layout = sceneLayout(state, SIZE);
    expect(layout, 'a layout').toBeDefined();
    const { sun, pixelsPerMetre: ppm } = layout ?? {};
    const expected = state.sectors.a.sweptPoints.map((p) => ({
      x: sun.x + p.x * ppm,
      y: sun.y - p.y * ppm,
    }));
    layout.sectors.a.swept.forEach((p, i) => {
      expect(p.x).toBeCloseTo(expected[i].x, 9);
      expect(p.y).toBeCloseTo(expected[i].y, 9);
    });
    const { ctx, log } = recorder();
    drawScene(ctx, state, SIZE, []);
    expect(filled(log, layout.sectors.a.swept)).toHaveLength(1);
    expect(layout.sectors.b.swept).toBeNull();
  });

  // SIM-003.4: what is stroked on the stage is the boundary the comparison uses.
  it('strokes both whole sectors along the points of the layout', () => {
    const state = computeState({ time: 0 });
    const layout = sceneLayout(state, SIZE);
    const { ctx, log } = recorder();
    drawScene(ctx, state, SIZE, []);
    const paths = strokesOf(log).map((s) => s.path);
    for (const name of ['a', 'b']) expect(paths).toContainEqual(layout.sectors[name].points);
  });

  it('draws the same frame for the same state and writes no text', () => {
    const draw = () => {
      const { ctx, log } = recorder();
      drawScene(
        ctx,
        computeState({ time: 280 * DAY }),
        SIZE,
        generateStars({ seed: 1, ...SIZE, count: 20 }),
      );
      return log;
    };
    const first = draw();
    expect(first.length).toBeGreaterThan(100);
    expect(draw()).toEqual(first);
    expect(first.some(([name]) => /Text$/.test(name))).toBe(false);
  });
});

// SIM-003.9: the whole range of eccentricity in the slider's steps, both ends of the interval.
// The bounds are computed first and asserted once, so that the many cases stay cheap.
describe('framing across the whole range', () => {
  /** The stage on the supported viewports, from the phone to the wide window. */
  const SIZES = [358, ...STAGES.map((s) => s.width)].map((n) => ({ width: n, height: n }));
  const ECCENTRICITIES = Array.from({ length: 81 }, (_, i) => i / 100);
  const INTERVALS = [15, 90];
  const TIMES = Array.from({ length: 9 }, (_, i) => (i * PERIOD) / 8);
  /** Label sizes in logical pixels, a little larger than the page's Slovak labels measure. */
  const EXTENTS = {
    sun: { width: 40, height: 18 },
    planet: { width: 54, height: 18 },
    perihelion: { width: 76, height: 18 },
    aphelion: { width: 54, height: 18 },
    a: { width: 12, height: 18 },
    b: { width: 12, height: 18 },
  };

  /** Calls `visit` for every combination of eccentricity, interval, stage and time. */
  function everywhere(visit) {
    for (const eccentricity of ECCENTRICITIES) {
      for (const intervalDays of INTERVALS) {
        for (const time of TIMES) {
          const state = computeState({ time, eccentricity, intervalDays });
          for (const size of SIZES) {
            const where = `e=${eccentricity} ${intervalDays} d t=${time / DAY} stage ${size.width}`;
            visit(state, size, where);
          }
        }
      }
    }
  }

  /** How far outside the stage a set of boxes reaches, px; zero or less when inside. */
  const outside = (boxes, { width, height }) =>
    boxes.reduce(
      (most, b) =>
        Math.max(most, -b.x, -b.y, b.x + (b.width ?? 0) - width, b.y + (b.height ?? 0) - height),
      -Infinity,
    );

  it('keeps the orbit, the apsides, both sectors and the bodies inside the stage', () => {
    const failures = [];
    let cases = 0;
    everywhere((state, size, where) => {
      const layout = sceneLayout(state, size);
      const { sun, planet, sectors } = layout;
      const bodies = [sun, planet].map((b) => ({
        x: b.x - b.radius,
        y: b.y - b.radius,
        width: 2 * b.radius,
        height: 2 * b.radius,
      }));
      const all = [
        ...layout.orbit,
        layout.perihelion,
        layout.aphelion,
        ...sectors.a.points,
        ...sectors.b.points,
        ...(sectors.a.swept ?? []),
        ...(sectors.b.swept ?? []),
        ...bodies,
      ];
      cases += 1;
      if (!(layout.orbit.length > 700 && outside(all, size) <= 0)) failures.push(where);
      // The enlarged bodies stay apart, at perihelion too.
      if (Math.hypot(planet.x - sun.x, planet.y - sun.y) <= sun.radius + planet.radius) {
        failures.push(`${where}: bodies meet`);
      }
    });
    expect(cases).toBe(81 * 2 * 9 * 4);
    expect(failures.slice(0, 5)).toEqual([]);
  }, 60000);

  /** The labels of a state, with the point each of them names. */
  function labelled(state, size) {
    const layout = sceneLayout(state, size);
    const extents = { ...EXTENTS };
    if (state.circle) {
      delete extents.perihelion;
      delete extents.aphelion;
    }
    const anchors = {
      sun: layout.sun,
      planet: layout.planet,
      perihelion: layout.perihelion,
      aphelion: layout.aphelion,
      a: layout.sectors.a.mark,
      b: layout.sectors.b.mark,
    };
    return { layout, extents, anchors, placed: stageLabels(layout, extents) };
  }

  it('keeps every label inside the stage, the planet anywhere on its orbit', () => {
    const failures = [];
    everywhere((state, size, where) => {
      const { layout, extents, placed } = labelled(state, size);
      const boxes = Object.values(placed);
      if (boxes.length !== Object.keys(extents).length) failures.push(`${where}: ${boxes.length}`);
      if (outside(boxes, size) > 0) failures.push(`${where}: outside`);
      // The planet's label travels with it, so it must fit at every point of the orbit.
      if (state.time === 0) {
        const dx = placed.planet.x - layout.planet.x;
        const dy = placed.planet.y - layout.planet.y;
        const round = layout.orbit.map((p) => ({ ...extents.planet, x: p.x + dx, y: p.y + dy }));
        if (outside(round, size) > 0) failures.push(`${where}: planet label on the way`);
      }
    });
    expect(failures.slice(0, 5)).toEqual([]);
  }, 60000);

  // Amendment A26: one fixed offset for every label, whatever the time and the settings.
  it.each(SIZES.map((size) => [size.width, size]))(
    'keeps each label at one offset from what it names on a stage of %i',
    (_width, size) => {
      const first = {};
      const failures = [];
      for (const eccentricity of [0, 0.2, 0.5, 0.65, 0.8]) {
        for (const intervalDays of [15, 60, 90]) {
          for (let k = 0; k <= 96; k++) {
            const state = computeState({ time: (k * PERIOD) / 96, eccentricity, intervalDays });
            const { anchors, placed } = labelled(state, size);
            for (const [name, box] of Object.entries(placed)) {
              const offset = { x: box.x - anchors[name].x, y: box.y - anchors[name].y };
              first[name] ??= offset;
              if (Math.hypot(offset.x - first[name].x, offset.y - first[name].y) > 1e-9) {
                failures.push(`${name} e=${eccentricity} ${intervalDays} d k=${k}`);
              }
            }
          }
        }
      }
      expect(Object.keys(first)).toHaveLength(6);
      expect(failures.slice(0, 5)).toEqual([]);
    },
    60000,
  );

  it('reads clearly when ready at the default settings: no label meets a body', () => {
    const meet = (a, b) =>
      a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    for (const size of SIZES) {
      const { layout, placed } = labelled(computeState({ time: 0 }), size);
      const bodies = [layout.sun, layout.planet].map((b) => ({
        x: b.x - b.radius,
        y: b.y - b.radius,
        width: 2 * b.radius,
        height: 2 * b.radius,
      }));
      for (const [name, label] of Object.entries(placed)) {
        for (const body of bodies) {
          expect(meet(label, body), `${size.width}: ${name}`).toBe(false);
        }
      }
    }
  });
});

describe('area comparison, form (c)', () => {
  /** The state at the end of the run, with the comparison as far as `elapsed` seconds. */
  const compared = (elapsed, parameters = {}) =>
    computeState({ time: PERIOD, ...parameters, comparison: { requested: true, elapsed } });
  /** The drawing on the phone, and the wider and flatter ones of the two wide windows. */
  const VIEWS = [VIEW, { width: 488, height: 208 }, { width: 612, height: 340 }];

  // SIM-003.4: one boundary for the orbit and for the comparison.
  it('shows the sectors of the stage, only moved and uniformly scaled', () => {
    const state = END();
    const stage = sceneLayout(state, SIZE);
    const compare = comparisonLayout(state, VIEW);
    for (const name of ['a', 'b']) {
      const from = stage?.sectors[name].points ?? [];
      const to = compare?.[name].shape ?? [];
      expect(from.length).toBeGreaterThan(700);
      expect(to).toHaveLength(from.length);
      const k = compare.pixelsPerMetre / stage.pixelsPerMetre;
      to.forEach((p, i) => {
        expect(p.x - to[0].x).toBeCloseTo((from[i].x - from[0].x) * k, 8);
        expect(p.y - to[0].y).toBeCloseTo((from[i].y - from[0].y) * k, 8);
      });
    }
  });

  // Owner review 2026-12-05 (chore c10): no outline of an area before the planet has swept it.
  it('draws nothing of a sector before the planet has begun to sweep it', () => {
    const start = computeState({ time: 0 });
    const layout = comparisonLayout(start, VIEW);
    expect(layout.a.drawn).toBeNull();
    expect(layout.b.drawn).toBeNull();
    const { ctx, log } = recorder();
    drawComparison(ctx, start, VIEW);
    expect(fills(log)).toEqual([]);
    expect(strokesOf(log)).toEqual([]);
  });

  it('draws a sector as it is swept: the swept part only, from the boundary of the stage', () => {
    const base = computeState({ time: 0 });
    const { start, end } = base.sectors.a;
    const state = computeState({ time: (start + end) / 2 });
    const layout = comparisonLayout(state, VIEW);
    const whole = comparisonLayout(END(), VIEW);
    expect(layout.b.drawn).toBeNull();
    const { drawn } = layout.a;
    expect(polygonArea(drawn)).toBeLessThan(0.6 * polygonArea(layout.a.outline));
    expect(polygonArea(drawn)).toBeGreaterThan(0.4 * polygonArea(layout.a.outline));
    // The same transformation as the whole sector: its area is the area the model says is swept.
    const area = state.sectors.a.swept * layout.pixelsPerMetre ** 2;
    expect(Math.abs(polygonArea(drawn) / area - 1)).toBeLessThan(1e-6);
    expect(drawn[0]).toEqual(whole.a.outline[0]);
    const { ctx, log } = recorder();
    drawComparison(ctx, state, VIEW);
    expect(fills(log).map((f) => f.path)).toEqual([drawn]);
    expect(strokesOf(log)).toEqual([{ alpha: 1, path: drawn }]);
  });

  it('draws the whole sector once it is swept, and nothing of the one still to come', () => {
    const state = computeState({ time: PERIOD / 2 });
    const layout = comparisonLayout(state, VIEW);
    const end = comparisonLayout(END(), VIEW);
    expect(layout.a.drawn).toEqual(end.a.outline);
    expect(layout.a.shape).toEqual(end.a.outline);
    expect(layout.b.drawn).toBeNull();
    const { ctx, log } = recorder();
    drawComparison(ctx, state, VIEW);
    expect(fills(log).map((f) => f.path)).toEqual([layout.a.shape]);
    expect(strokesOf(log)).toEqual([{ alpha: 1, path: layout.a.shape }]);
  });

  it('shows the two sectors and nothing else until the learner asks', () => {
    const state = END();
    const layout = comparisonLayout(state, VIEW);
    expect(layout).toMatchObject({ a: { copy: null }, b: { copy: null }, equals: null });
    const { ctx, log } = recorder();
    drawComparison(ctx, state, VIEW);
    expect(fills(log).map((f) => f.path)).toEqual([layout.a.shape, layout.b.shape]);
  });

  it('sets out from a copy of each sector, the sector itself staying where it is', () => {
    const still = comparisonLayout(END(), VIEW);
    for (const elapsed of [0, 0.4, 1.5]) {
      const layout = comparisonLayout(compared(elapsed), VIEW);
      for (const name of ['a', 'b']) expect(layout[name].shape).toEqual(still[name].shape);
    }
    const first = comparisonLayout(compared(0), VIEW);
    for (const name of ['a', 'b']) {
      expect(first[name].copy.slice(0, -1)).toEqual(first[name].shape);
    }
  });

  // The way is the transformation of the model, eased at both ends: s^2 (3 - 2 s).
  it.each([
    [0.375, 0.15625],
    [0.75, 0.5],
    [1.125, 0.84375],
  ])('%s s after the press the copy is the transformation at %s', (elapsed, progress) => {
    const state = compared(elapsed);
    const layout = comparisonLayout(state, VIEW);
    const { ctx, log } = recorder();
    drawComparison(ctx, state, VIEW);
    for (const name of ['a', 'b']) {
      const { outline, target, copy } = layout[name];
      expect(copy).toEqual(morphToRectangle({ boundary: outline, rect: target, progress }));
      expect(filled(log, copy)).toHaveLength(1);
      const area = state.sectors[name].area * layout.pixelsPerMetre ** 2;
      expect(Math.abs(polygonArea(copy) / area - 1)).toBeLessThan(1e-5);
    }
    expect(layout.equals).toBeNull();
  });

  it('ends in two rectangles of one width and equal height on one baseline', () => {
    const state = compared(1.5);
    const layout = comparisonLayout(state, VIEW);
    for (const name of ['a', 'b']) {
      const { target, copy } = layout[name];
      expect(target.width).toBeCloseTo(RECTANGLE_WIDTH * layout.pixelsPerMetre, 9);
      const area = (target.width * target.height) / layout.pixelsPerMetre ** 2;
      expect(Math.abs(area / state.sectors[name].area - 1)).toBeLessThan(1e-12);
      for (const corner of corners(target)) expect(copy).toContainEqual(corner);
      expect(Math.abs(polygonArea(copy) / (target.width * target.height) - 1)).toBeLessThan(1e-12);
    }
    const { a, b } = layout;
    expect(a.target.width).toBe(b.target.width);
    // Relative 1e-12: the two analytic areas are equal to floating point.
    expect(Math.abs(a.target.height / b.target.height - 1)).toBeLessThan(1e-12);
    expect(a.target.y + a.target.height).toBeCloseTo(b.target.y + b.target.height, 9);
    expect(layout.equals.x).toBeGreaterThan(a.target.x + a.target.width);
    expect(layout.equals.x).toBeLessThan(b.target.x);
    expect(layout.equals.y).toBeGreaterThan(0);
    expect(layout.equals.y).toBeLessThan(VIEW.height);
  });

  it('keeps everything inside the drawing at one scale, for all settings and on the way', () => {
    const failures = [];
    for (const view of VIEWS) {
      let scale = null;
      for (let e = 0; e <= 80; e += 4) {
        for (let intervalDays = 15; intervalDays <= 90; intervalDays += 15) {
          for (const elapsed of [0, 0.3, 0.6, 0.75, 0.9, 1.2, 1.5]) {
            const parameters = { eccentricity: e / 100, intervalDays };
            const layout = comparisonLayout(compared(elapsed, parameters), view);
            const where = `${view.width} e=${e / 100} ${intervalDays} d ${elapsed} s`;
            scale ??= layout.pixelsPerMetre;
            if (layout.pixelsPerMetre !== scale) failures.push(`${where}: scale`);
            for (const name of ['a', 'b']) {
              const { shape, copy, target } = layout[name];
              const all = [...shape, ...copy, ...corners(target)];
              const xs = all.map((p) => p.x);
              const ys = all.map((p) => p.y);
              if (
                Math.min(...xs) < 0 ||
                Math.max(...xs) > view.width ||
                Math.min(...ys) < 0 ||
                Math.max(...ys) > view.height
              ) {
                failures.push(`${where} ${name}: outside`);
              }
              // The sectors stay clear of the row of the rectangles.
              if (Math.max(...shape.map((p) => p.y)) >= target.y) failures.push(`${where}: row`);
            }
          }
        }
      }
    }
    expect(failures.slice(0, 5)).toEqual([]);
  }, 60000);

  it('spreads its two columns over a wider drawing, at the scale its height allows', () => {
    const wide = { width: 612, height: 280 };
    const [narrow, broad] = [VIEW, wide].map((view) => comparisonLayout(END(), view));
    expect(broad.pixelsPerMetre).toBe(narrow.pixelsPerMetre);
    expect(broad.a.centre).toBeGreaterThan(narrow.a.centre);
    expect(broad.b.centre - broad.a.centre).toBeGreaterThan(narrow.b.centre - narrow.a.centre);
    expect(COMPARISON_VIEW.width / COMPARISON_VIEW.height).toBeCloseTo(VIEW.width / VIEW.height, 6);
  });
});
