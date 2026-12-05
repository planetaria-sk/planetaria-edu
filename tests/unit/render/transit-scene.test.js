import { describe, it, expect } from 'vitest';
import {
  COLOURS,
  STAR_VIEW,
  curveLayout,
  drawCurve,
  drawStar,
  starLayout,
} from '../../../site/lib/render/transit-scene.js';
import { AXIS_HOURS, computeState, depthLevel } from '../../../site/lib/core/transit-state.js';
import { SYSTEMS } from '../../../site/lib/physics/transit-systems.js';
import { recorder } from '../_helpers/recorder.js';

const STAR_SIZES = [
  { width: 342, height: 180 },
  { width: 560, height: 300 },
  { width: 840, height: 400 },
];
const CURVE_SIZES = [
  { width: 342, height: 240 },
  { width: 560, height: 230 },
  { width: 840, height: 290 },
];
const IDS = SYSTEMS.map((s) => s.id);
const state = (system, progress = 0, extra = {}) => computeState({ system, progress, ...extra });
const draw = (drawing, ...args) => {
  const { ctx, log } = recorder();
  drawing(ctx, ...args);
  return log;
};
const values = (log, name) => log.filter(([n]) => n === `set ${name}`).map(([, v]) => v);
const noText = (log) => !log.some(([n]) => n === 'fillText' || n === 'strokeText');

describe('SIM-005 the star and what crosses it (SIM-005.9)', () => {
  it('draws star, planet, moon and rings to one scale', () => {
    for (const size of STAR_SIZES) {
      const scale = Math.min(
        size.width / (2 * STAR_VIEW.halfWidth),
        size.height / (2 * STAR_VIEW.halfHeight),
      );
      for (const id of IDS) {
        const s = state(id, 0.5);
        const layout = starLayout(s, size);
        const perMetre = scale / s.starRadius;
        expect(layout.star.r).toBeCloseTo(scale, 9);
        expect(layout.planet.r).toBeCloseTo(s.planetRadius * perMetre, 9);
        expect(layout.planet.x - layout.star.x).toBeCloseTo(s.scene.discs[0].x * perMetre, 9);
        expect(layout.moon === undefined).toBe(s.scene.discs.length === 1);
        if (layout.moon) {
          expect(layout.moon.r).toBeCloseTo(s.scene.discs[1].radius * perMetre, 9);
        }
        if (layout.ring) {
          const outer = Math.max(...s.scene.ring.bands.map((b) => b.outer)) * perMetre;
          expect(Math.max(...layout.ring.bands.map((b) => b.outer))).toBeCloseTo(outer, 9);
          expect(layout.ring.squeeze).toBe(Math.sin(s.scene.ring.tilt));
        }
      }
    }
  });

  it('keeps every body inside the picture through every run', () => {
    for (const size of STAR_SIZES) {
      for (const id of IDS) {
        for (let progress = 0; progress <= 1; progress += 0.05) {
          const l = starLayout(state(id, Math.min(progress, 1)), size);
          const outer = l.ring ? Math.max(...l.ring.bands.map((b) => b.outer)) : 0;
          for (const body of [l.star, l.planet, l.moon].filter(Boolean)) {
            const r = body === l.planet ? Math.max(body.r, outer) : body.r;
            expect(body.x - r, id).toBeGreaterThanOrEqual(0);
            expect(body.x + r, id).toBeLessThanOrEqual(size.width);
            expect(body.y - r).toBeGreaterThanOrEqual(0);
            expect(body.y + r).toBeLessThanOrEqual(size.height);
          }
        }
      }
    }
  });

  // PL-4.7: each label has one side of the thing it names.
  it('names the star, the planet and the moon, each on one side for the whole run', () => {
    for (const id of IDS) {
      const sides = new Set();
      for (const progress of [0, 0.3, 0.5, 0.8, 1]) {
        const l = starLayout(state(id, progress), STAR_SIZES[1]);
        sides.add(l.labels.map((a) => `${a.name}:${a.side}`).join(' '));
      }
      expect(sides.size).toBe(1);
      const moon = state(id).scene.discs.length > 1 ? ' moon:above' : '';
      expect([...sides][0]).toBe(`star:aboveEnd planet:below${moon}`);
    }
  });

  it('puts a ring round a planet or moon too small to be found, only then', () => {
    const size = STAR_SIZES[1];
    expect(starLayout(state('mars'), size).planet.locator).toBeGreaterThan(0);
    expect(starLayout(state('jupiter'), size).planet.locator).toBe(0);
    expect(starLayout(state('earth-moon'), size).moon.locator).toBeGreaterThan(0);
    expect(starLayout(state('model-moon'), size).moon.locator).toBe(0);
  });

  it('draws a uniform disc without any shading, and no text', () => {
    for (const id of IDS) {
      const log = draw(drawStar, state(id, 0.5), STAR_SIZES[1]);
      expect(noText(log)).toBe(true);
      expect(log.some(([n]) => n === 'createRadialGradient')).toBe(false);
      expect(values(log, 'fillStyle')).toContain(COLOURS.star);
      expect(values(log, 'fillStyle')).toContain(COLOURS.planet);
    }
  });

  it('draws each ring band as opaque as the model takes it to be, and none without rings', () => {
    const alphas = values(draw(drawStar, state('saturn', 0.5), STAR_SIZES[1]), 'globalAlpha');
    for (const opacity of [0.15, 0.8, 0.05, 0.5]) expect(alphas).toContain(opacity);
    const bare = values(
      draw(drawStar, state('saturn', 0.5, { rings: false }), STAR_SIZES[1]),
      'globalAlpha',
    );
    expect(bare).not.toContain(0.8);
  });

  it('is a pure function of state and size', () => {
    const s = state('model-ring', 0.4);
    expect(draw(drawStar, s, STAR_SIZES[0])).toEqual(draw(drawStar, s, STAR_SIZES[0]));
  });
});

describe('SIM-005 the light curve (SIM-005.4, .5, .12)', () => {
  it('has one depth axis for every option, whatever its depth', () => {
    for (const size of CURVE_SIZES) {
      const first = curveLayout(state('mars'), size);
      for (const id of IDS) {
        const l = curveLayout(state(id), size);
        expect(l.plot).toEqual(first.plot);
        expect(l.ticks.y).toEqual(first.ticks.y);
      }
      expect(first.ticks.y.map((t) => t.value)).toEqual([0, 1e-5, 1e-4, 1e-3, 1e-2, 1e-1]);
    }
  });

  it('keeps the level of no dip off the top edge and the deepest tick inside the plot', () => {
    const l = curveLayout(state('mars'), CURVE_SIZES[0]);
    expect(l.ticks.y[0].y - l.plot.top).toBeGreaterThanOrEqual(10);
    expect(l.ticks.y[0].y).toBeGreaterThanOrEqual(20);
    expect(l.ticks.y.at(-1).y).toBeCloseTo(l.plot.bottom, 9);
  });

  it('places a depth by its logarithm: deeper is lower', () => {
    const s = state('jupiter', 0.5);
    const l = curveLayout(s, CURVE_SIZES[1]);
    const flat = l.ticks.y[0].y;
    expect(l.marker.y).toBeCloseTo(flat + depthLevel(s.depth) * (l.plot.bottom - flat), 9);
  });

  it('has the time axis in hours, the same for every option of a group', () => {
    for (const id of IDS) {
      const s = state(id, 0.5);
      const l = curveLayout(s, CURVE_SIZES[1]);
      const half = AXIS_HOURS[s.group];
      expect(l.ticks.x[0]).toEqual({ value: -half, x: l.plot.left });
      expect(l.ticks.x.at(-1).value).toBe(half);
      expect(l.ticks.x.at(-1).x).toBeCloseTo(l.plot.right, 9);
      expect(l.ticks.x.map((t) => t.value)).toContain(0);
    }
  });

  it('keeps the curve and the marker inside the plot', () => {
    for (const size of CURVE_SIZES) {
      for (const id of IDS) {
        for (const enlarged of [false, true]) {
          const l = curveLayout(state(id, 0.7, { enlarged }), size);
          for (const p of [...l.points, l.marker]) {
            expect(p.x).toBeGreaterThanOrEqual(l.plot.left - 1e-9);
            expect(p.x).toBeLessThanOrEqual(l.plot.right + 1e-9);
            expect(p.y, id).toBeGreaterThanOrEqual(l.plot.top);
            expect(p.y, id).toBeLessThanOrEqual(l.plot.bottom + 1e-9);
          }
        }
      }
    }
  });

  // SIM-005.7: the enlarged view is linear, from 0 to 100 ppm, and shows the marks of the Moon.
  it('enlarges the Earth with the Moon on a linear axis', () => {
    const s = state('earth-moon', 0.5, { enlarged: true });
    const l = curveLayout(s, CURVE_SIZES[1]);
    expect(l.ticks.y.map((t) => t.value)).toEqual([0, 25e-6, 50e-6, 75e-6, 100e-6]);
    const flat = l.ticks.y[0].y;
    const height = l.plot.bottom - flat;
    expect(l.marker.y).toBeCloseTo(flat + (s.depth / 100e-6) * height, 9);
    // The step the Moon adds is tall enough to be seen.
    expect(((s.maxDepth - 83.9e-6) / 100e-6) * height).toBeGreaterThan(8);
  });

  // SIM-005.6: the marker and the curve stand at the time of the picture.
  it('places the marker and every point of the curve at its time on the axis', () => {
    for (const size of CURVE_SIZES) {
      for (const id of IDS) {
        for (const progress of [0, 0.35, 1]) {
          const s = state(id, progress);
          const l = curveLayout(s, size);
          const [from, to] = [l.ticks.x[0], l.ticks.x.at(-1)];
          const x = (seconds) =>
            from.x + ((seconds / 3600 - from.value) / (to.value - from.value)) * (to.x - from.x);
          expect(l.marker.x, id).toBeCloseTo(x(s.time), 9);
          expect(l.points).toHaveLength(s.curve.times.length);
          l.points.forEach((point, i) => {
            expect(point.time).toBe(s.curve.times[i]);
            expect(point.x).toBeCloseTo(x(point.time), 9);
          });
        }
      }
    }
  });

  // PL-4.7: taking the rings off moves no label away from its planet.
  it('keeps the name of a planet at one offset with and without its rings', () => {
    const size = STAR_SIZES[1];
    for (const id of ['saturn', 'saturn-rings', 'model-ring']) {
      const planet = (rings) => starLayout(state(id, 0.5, { rings }), size).labels[1];
      expect(planet(false), id).toEqual(planet(true));
    }
  });

  it('marks the time of the picture and draws no text', () => {
    const s = state('jupiter', 0.5);
    const log = draw(drawCurve, s, CURVE_SIZES[1]);
    const l = curveLayout(s, CURVE_SIZES[1]);
    expect(noText(log)).toBe(true);
    expect(log.some(([n, x, y]) => n === 'arc' && x === l.marker.x && y === l.marker.y)).toBe(true);
    expect(values(log, 'fillStyle')).toContain(COLOURS.marker);
  });
});
