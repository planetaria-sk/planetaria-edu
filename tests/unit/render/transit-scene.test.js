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
import { SYSTEMS, systemById } from '../../../site/lib/physics/transit-systems.js';
import { recorder } from '../_helpers/recorder.js';
import { once } from '../_helpers/memo.js';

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
// The states are only read, and a curve is the dearest part of one: each is built once.
const state = once((system, progress = 0, extra = {}) =>
  computeState({ system, progress, ...extra }),
);
const draw = (drawing, ...args) => {
  const { ctx, log } = recorder();
  drawing(ctx, ...args);
  return log;
};
const values = (log, name) => log.filter(([n]) => n === `set ${name}`).map(([, v]) => v);
const noText = (log) => !log.some(([n]) => n === 'fillText' || n === 'strokeText');

describe('SIM-005 the star and what crosses it (SIM-005.9)', () => {
  it.each(IDS)('%s: draws star, planet, moon and rings to one scale', (id) => {
    for (const size of STAR_SIZES) {
      const scale = Math.min(
        size.width / (2 * STAR_VIEW.halfWidth),
        size.height / (2 * STAR_VIEW.halfHeight),
      );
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
      expect(first.ticks.y.map((t) => t.value)).toEqual([0, 1e-3, 5e-3, 1e-2]);
    }
  });

  it('keeps the level of no dip off the top edge and the deepest tick inside the plot', () => {
    const l = curveLayout(state('mars'), CURVE_SIZES[0]);
    expect(l.ticks.y[0].y - l.plot.top).toBeGreaterThanOrEqual(10);
    expect(l.ticks.y[0].y).toBeGreaterThanOrEqual(20);
    // The deepest tick, 1 %, lies half way down the axis, which ends at 2 %.
    const deepest = l.ticks.y.at(-1);
    expect(deepest.y).toBeLessThan(l.plot.bottom);
    expect(deepest.y - l.ticks.y[0].y).toBeCloseTo(
      Math.sqrt(0.01 / 0.02) * (l.plot.bottom - l.ticks.y[0].y),
      9,
    );
  });

  it('places a depth by the square root: deeper is lower', () => {
    const s = state('jupiter', 0.5);
    const l = curveLayout(s, CURVE_SIZES[1]);
    const flat = l.ticks.y[0].y;
    expect(l.marker.y).toBeCloseTo(flat + depthLevel(s.depth) * (l.plot.bottom - flat), 9);
  });

  it.each(IDS)('%s: has the time axis in hours of its group, behind the switch', (id) => {
    const s = state(id, 0.5, { commonAxis: true });
    const l = curveLayout(s, CURVE_SIZES[1]);
    const half = AXIS_HOURS[s.group];
    expect(l.ticks.x[0]).toEqual({ value: -half, x: l.plot.left });
    expect(l.ticks.x.at(-1).value).toBe(half);
    expect(l.ticks.x.at(-1).x).toBeCloseTo(l.plot.right, 9);
    expect(l.ticks.x.map((t) => t.value)).toContain(0);
  });

  // Amended 2026-12-05 (chore c10): by default the axis fits the transit.
  it('puts the ends of the fitted axis at the edges of the plot, the round values between', () => {
    for (const size of CURVE_SIZES) {
      for (const id of IDS) {
        const s = state(id, 0.5);
        const l = curveLayout(s, size);
        expect(l.x(s.axis.from)).toBeCloseTo(l.plot.left, 9);
        expect(l.x(s.axis.to)).toBeCloseTo(l.plot.right, 9);
        expect(l.ticks.x.map((t) => t.value)).toEqual(s.axis.ticks);
        expect(l.ticks.digits).toBe(s.axis.digits);
        for (const tick of l.ticks.x) {
          expect(tick.x).toBeCloseTo(l.x(tick.value), 9);
          expect(tick.x).toBeGreaterThanOrEqual(l.plot.left - 1e-9);
          expect(tick.x).toBeLessThanOrEqual(l.plot.right + 1e-9);
        }
      }
    }
  });

  it('keeps the curve and the marker inside the plot', () => {
    for (const size of CURVE_SIZES) {
      for (const id of IDS) {
        for (const enlarged of [false, true]) {
          const l = curveLayout(state(id, 0.7, { enlarged }), size);
          // The extremes of the curve and the marker together: all are inside when these are.
          const every = [...l.points, l.marker];
          const xs = every.map((p) => p.x);
          const ys = every.map((p) => p.y);
          expect(Math.min(...xs)).toBeGreaterThanOrEqual(l.plot.left - 1e-9);
          expect(Math.max(...xs)).toBeLessThanOrEqual(l.plot.right + 1e-9);
          expect(Math.min(...ys), id).toBeGreaterThanOrEqual(l.plot.top);
          expect(Math.max(...ys), id).toBeLessThanOrEqual(l.plot.bottom + 1e-9);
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
          const x = (seconds) =>
            l.plot.left +
            ((seconds / 3600 - s.axis.from) / (s.axis.to - s.axis.from)) *
              (l.plot.right - l.plot.left);
          expect(l.marker.x, id).toBeCloseTo(x(s.time), 9);
          expect(l.points).toHaveLength(s.curve.times.length);
          // Each point at the time of the curve, and at most 5e-10 px from its place on the axis
          // (what toBeCloseTo(..., 9) allows): the first that fails is named.
          const off = l.points.findIndex(
            (point, i) =>
              point.time !== s.curve.times[i] || !(Math.abs(point.x - x(point.time)) < 5e-10),
          );
          expect(off, id).toBe(-1);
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

// ---- Owner review 2026-12-05 (chore c10) ----

describe('SIM-005 the contacts marked on the curve', () => {
  const HOUR = 3600;
  it('puts each mark at the time of its contact, on the curve', () => {
    for (const size of CURVE_SIZES) {
      for (const id of ['jupiter', 'saturn', 'saturn-rings', 'earth-moon', 'model-ring']) {
        const s = state(id, 0.5);
        const l = curveLayout(s, size);
        expect(l.marks.length, id).toBe(s.marks.length);
        l.marks.forEach((mark, i) => {
          expect(mark).toMatchObject({ kind: s.marks[i].kind, edge: s.marks[i].edge });
          expect(mark.x).toBeCloseTo(l.x(s.marks[i].time / HOUR), 9);
          const point = l.points.find((p) => p.time === s.marks[i].time);
          expect(point, `${id} ${mark.kind} ${mark.edge}`).toBeDefined();
          expect(mark.y).toBe(point.y);
          expect(mark.x).toBeGreaterThanOrEqual(l.plot.left - 1e-9);
          expect(mark.x).toBeLessThanOrEqual(l.plot.right + 1e-9);
        });
      }
    }
  });

  it('draws one glyph for each mark, one colour for each kind, no text, and the same every time', () => {
    const s = state('saturn-rings', 0.5);
    const log = draw(drawCurve, s, CURVE_SIZES[2]);
    expect(noText(log)).toBe(true);
    expect(draw(drawCurve, s, CURVE_SIZES[2])).toEqual(log);
    const fills = values(log, 'fillStyle');
    for (const kind of ['planet', 'ring']) expect(fills).toContain(COLOURS.marks[kind]);
    expect(fills).not.toContain(COLOURS.marks.moon);
    // Three kinds, three shapes: the page names them in a legend, and a shape is no colour alone.
    expect(new Set(Object.values(COLOURS.marks)).size).toBe(3);
    const moon = draw(drawCurve, state('earth-moon', 0.5), CURVE_SIZES[2]);
    expect(values(moon, 'fillStyle')).toContain(COLOURS.marks.moon);
  });
});

describe('SIM-005 Saturn with and without its rings, on the axis it opens with', () => {
  /** The width, px, of the ingress of the outermost body: first contact to wholly on the disc. */
  const ingress = (id, rings, size) => {
    const system = systemById(id);
    const s = state(id, 0.5, { rings });
    const l = curveLayout(s, size);
    const speed = s.speed;
    const radius = rings
      ? Math.max(...system.ring.bands.map((b) => b.outer))
      : system.planet.radius;
    const first = l.marks.find((m) => m.kind === (rings ? 'ring' : 'planet') && m.edge === 'first');
    const inside = l.x(-(system.star.radius - radius) / speed / 3600);
    return { first: first.x, width: inside - first.x, maxY: Math.max(...l.points.map((p) => p.y)) };
  };

  // Measured widths, px, of the ingress of Saturn at the two widths of the curve of the page
  // (the plot is 740 px wide at 1440 px, 262 px at 390 px): with rings 81 and 29, without 34 and 12.
  it.each([
    [840, 290, 75, 26],
    [342, 240, 26, 9],
  ])('the ingress with rings is wider by a factor of 2.3 or more: %i px', (width, height, a, b) => {
    const size = { width, height };
    const rings = ingress('saturn', true, size);
    const bare = ingress('saturn', false, size);
    expect(rings.width).toBeGreaterThanOrEqual(a);
    expect(bare.width).toBeGreaterThanOrEqual(b);
    expect(rings.width / bare.width).toBeGreaterThan(2.3);
    // The difference itself is plain to see.
    expect(rings.width - bare.width).toBeGreaterThanOrEqual(a - b - 4);
    // The first contact of the rings lies earlier than that of the bare planet.
    expect(rings.first).toBeLessThan(bare.first);
  });

  it('is deeper with the rings: the lowest point of the curve is lower on the page', () => {
    const size = CURVE_SIZES[2];
    expect(ingress('saturn', true, size).maxY).toBeGreaterThan(ingress('saturn', false, size).maxY);
  });

  it('has the shoulders: at the first contact of the planet the curve is already well down', () => {
    const size = CURVE_SIZES[2];
    const l = curveLayout(state('saturn', 0.5), size);
    const flat = l.ticks.y[0].y;
    const planet = l.marks.find((m) => m.kind === 'planet' && m.edge === 'first');
    expect(planet.y - flat).toBeGreaterThan(30);
    const bare = curveLayout(state('saturn', 0.5, { rings: false }), size);
    expect(bare.marks.find((m) => m.kind === 'planet' && m.edge === 'first').y).toBe(flat);
  });
});

describe('SIM-005 the small dips and the ingress on the square root axis', () => {
  // The curve of the page at 1440 px (818 x 260) and at 390 px (332 x 250).
  const PAGE = [
    { width: 818, height: 260 },
    { width: 332, height: 250 },
  ];
  const dip = (id, size) => {
    const l = curveLayout(state(id, 0.5), size);
    return Math.max(...l.points.map((p) => p.y)) - l.ticks.y[0].y;
  };

  // Measured: Mars 6.8 px and 6.4 px, the Earth 12.7 px and 12.0 px at 1440 and 390.
  it.each(PAGE)('draws the dip of Mars at least 6 px and of the Earth 11 px: %j', (size) => {
    expect(dip('mars', size)).toBeGreaterThanOrEqual(6);
    expect(dip('earth', size)).toBeGreaterThanOrEqual(11);
    expect(dip('earth', size)).toBeGreaterThan(1.8 * dip('mars', size));
  });

  // The measure of "no vertical jump": the first step of the curve of Jupiter after the first
  // contact, in px of y, and the largest step between two neighbouring points of the whole curve.
  // On the logarithmic axis the first step was 62.8 px, 40 % of the depth drawn, in 0.8 px of x.
  it.each(PAGE)('draws no vertical jump at the ingress of Jupiter: %j', (size) => {
    const l = curveLayout(state('jupiter', 0.5), size);
    const flat = l.ticks.y[0].y;
    const first = l.points.findIndex((p) => p.y > flat + 1e-9);
    const drawn = Math.max(...l.points.map((p) => p.y)) - flat;
    expect(l.points[first].y - flat).toBeLessThan(1);
    let largest = 0;
    for (let i = 1; i < l.points.length; i++) {
      largest = Math.max(largest, Math.abs(l.points[i].y - l.points[i - 1].y));
    }
    expect(largest / drawn).toBeLessThan(0.04);
    expect(largest).toBeLessThan(7);
  });
});

describe('SIM-005 the simulated measurements on the curve (owner, 2026-12-06)', () => {
  const on = (id, extra = {}) => state(id, 1, { measurements: true, ...extra });

  it('changes nothing with the switch off: no dots, no means, the square root axis as before', () => {
    for (const size of CURVE_SIZES) {
      const off = curveLayout(state('jupiter', 0.5), size);
      expect(off.dots).toEqual([]);
      expect(off.means).toEqual([]);
      expect(off.ticks.y.map((t) => t.value)).toEqual([0, 1e-3, 5e-3, 1e-2]);
      expect(off.ticks.y[0].y).toBeCloseTo(off.plot.top + 14, 9);
    }
  });

  it('draws a linear axis fitted to the option and the telescope, symmetric about the level', () => {
    for (const size of CURVE_SIZES) {
      for (const [id, precision] of [
        ['jupiter', 'ground'],
        ['jupiter', 'space'],
        ['earth', 'ground'],
        ['earth', 'space'],
      ]) {
        const s = on(id, { precision });
        const l = curveLayout(s, size);
        expect(l.ticks.y.map((t) => t.value)).toEqual(s.fitted.ticks);
        const zero = l.ticks.y.find((t) => t.value === 0).y;
        // The level is in the middle of the plot, the same scale above it as below.
        expect(zero).toBeCloseTo((l.plot.top + l.plot.bottom) / 2, 9);
        const steps = l.ticks.y.map((t) => t.y);
        const gap = steps[1] - steps[0];
        for (let i = 1; i < steps.length; i++) expect(steps[i] - steps[i - 1]).toBeCloseTo(gap, 9);
        expect(steps[0]).toBeGreaterThanOrEqual(l.plot.top - 1e-9);
        expect(steps.at(-1)).toBeLessThanOrEqual(l.plot.bottom + 1e-9);
        // Dips go down: a depth is below the level, scatter beyond it above.
        expect(l.ticks.y.find((t) => t.value === s.fitted.half).y).toBeGreaterThan(zero);
        expect(l.ticks.y.find((t) => t.value === -s.fitted.half).y).toBeLessThan(zero);
      }
    }
  });

  it('draws the computed curve on the same axis', () => {
    for (const size of CURVE_SIZES) {
      const s = on('earth', { precision: 'space' });
      const l = curveLayout(s, size);
      const zero = l.ticks.y.find((t) => t.value === 0).y;
      const perDepth = (l.ticks.y.at(-1).y - zero) / s.fitted.half;
      const deepest = Math.max(...l.points.map((p) => p.y)) - zero;
      expect(deepest).toBeCloseTo(s.maxDepth * perDepth, 6);
      for (const p of l.points) {
        expect(p.y).toBeGreaterThanOrEqual(l.plot.top);
        expect(p.y).toBeLessThanOrEqual(l.plot.bottom);
      }
    }
  });

  // The Earth's 84 ppm: seen from space, under a pixel and lost in the scatter from the ground.
  it('draws the dip of the Earth at least 10 px deep from space and under 2 px from the ground', () => {
    for (const size of CURVE_SIZES) {
      const depthPx = (precision) => {
        const l = curveLayout(on('earth', { precision }), size);
        const zero = l.ticks.y.find((t) => t.value === 0).y;
        return Math.max(...l.points.map((p) => p.y)) - zero;
      };
      expect(depthPx('space'), `${size.width}`).toBeGreaterThanOrEqual(10);
      expect(depthPx('ground')).toBeLessThan(2);
    }
  });

  it('has a dot for each measurement reached, inside the plot, none beyond the axis', () => {
    for (const size of CURVE_SIZES) {
      for (const id of IDS) {
        for (const precision of ['ground', 'space']) {
          const s = on(id, { precision });
          const l = curveLayout(s, size);
          expect(l.dots.length).toBe(s.dots.length);
          for (const dot of l.dots) {
            expect(dot.x).toBeGreaterThanOrEqual(l.plot.left - 1e-9);
            expect(dot.x).toBeLessThanOrEqual(l.plot.right + 1e-9);
            expect(dot.y).toBeGreaterThanOrEqual(l.plot.top - 1e-9);
            expect(dot.y).toBeLessThanOrEqual(l.plot.bottom + 1e-9);
          }
        }
      }
    }
  });

  it('has a bar for the mean of each whole hour, across that hour, at its value', () => {
    for (const size of CURVE_SIZES) {
      const s = on('jupiter', { precision: 'space' });
      const l = curveLayout(s, size);
      expect(l.means.length).toBe(s.means.length);
      const zero = l.ticks.y.find((t) => t.value === 0).y;
      const perDepth = (l.ticks.y.at(-1).y - zero) / s.fitted.half;
      for (const [i, bar] of l.means.entries()) {
        expect(bar.x1 - bar.x0).toBeCloseTo(
          l.x(s.means[i].to / 3600) - l.x(s.means[i].from / 3600),
          9,
        );
        expect(bar.y).toBeCloseTo(zero + s.means[i].value * perDepth, 9);
      }
    }
  });

  it('scatters the ground dots over a wide band, the space dots in a thin one, round the curve', () => {
    const size = CURVE_SIZES[2];
    const spread = (precision) => {
      const l = curveLayout(on('earth', { precision }), size);
      const zero = l.ticks.y.find((t) => t.value === 0).y;
      const perDepth = (l.ticks.y.at(-1).y - zero) / on('earth', { precision }).fitted.half;
      // Measured in depth: the same pixels mean different depths on the two axes.
      const ys = l.dots.map((d) => (d.y - zero) / perDepth);
      return Math.max(...ys) - Math.min(...ys);
    };
    expect(spread('ground')).toBeGreaterThan(3 * spread('space'));
  });

  it('draws the dots as discs and the means as thicker bars, after the curve, and no text', () => {
    const log = draw(drawCurve, on('jupiter'), CURVE_SIZES[2]);
    expect(noText(log)).toBe(true);
    expect(values(log, 'fillStyle')).toContain(COLOURS.dots);
    expect(values(log, 'strokeStyle')).toContain(COLOURS.means);
    expect(COLOURS.dots).not.toBe(COLOURS.curve);
    expect(COLOURS.means).not.toBe(COLOURS.dots);
    const arcs = log.filter(([n]) => n === 'arc');
    expect(arcs.length).toBeGreaterThan(230);
    // With the switch off nothing of this is drawn.
    const quiet = draw(drawCurve, state('jupiter', 1), CURVE_SIZES[2]);
    expect(values(quiet, 'fillStyle')).not.toContain(COLOURS.dots);
    expect(values(quiet, 'strokeStyle')).not.toContain(COLOURS.means);
  });

  it('is a function of the state alone: the same dots at the same state', () => {
    expect(draw(drawCurve, on('saturn'), CURVE_SIZES[1])).toEqual(
      draw(drawCurve, on('saturn'), CURVE_SIZES[1]),
    );
  });
});
