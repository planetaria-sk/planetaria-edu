import { describe, it, expect } from 'vitest';
import * as scene from '../../../site/lib/render/cepheid-scene.js';
import {
  PRESETS,
  RUN,
  computeState,
  magnitudeAt,
  presetParameters,
} from '../../../site/lib/core/cepheid-state.js';
import { SECONDS_PER_DAY as DAY } from '../../../site/lib/physics/constants.js';
import { recorder } from '../_helpers/recorder.js';

const {
  STAR_COLOURS,
  GLOW_RADIUS,
  skyLayout,
  distanceLayout,
  chartLayout,
  drawSky,
  drawDistance,
  drawChart,
} = scene;

const SKY = [
  { width: 280, height: 120 },
  { width: 420, height: 150 },
];
const SPACE = SKY;
const CHARTS = [
  { width: 320, height: 200 },
  { width: 860, height: 260 },
];
const at = (preset, days = 0, extra = {}) =>
  computeState({ ...presetParameters(preset), time: days * DAY, ...extra });
const wide = computeState({ periodA: 2, distanceA: 20000, periodB: 60, distanceB: 500 });
const draw = (drawing, ...args) => {
  const { ctx, log } = recorder();
  drawing(ctx, ...args);
  return log;
};
const calls = (log, name) => log.filter(([n]) => n === name).map((entry) => entry.slice(1));
const noText = (log) => log.every(([name]) => !/Text/.test(name));
const named = (labels) => Object.fromEntries(labels.map((label) => [label.name, label]));

describe('SIM-007 the sky (SIM-007.2, .10)', () => {
  it('has the two stars at fixed places, of one fixed size, whatever the state', () => {
    for (const size of SKY) {
      const { stars, labels } = skyLayout(size);
      expect(stars.map((s) => [s.name, s.x, s.y, s.radius])).toEqual([
        ['a', 0.3 * size.width, 0.45 * size.height, GLOW_RADIUS],
        ['b', 0.7 * size.width, 0.45 * size.height, GLOW_RADIUS],
      ]);
      expect(labels.map((l) => [l.name, l.side])).toEqual([
        ['a', 'below'],
        ['b', 'below'],
      ]);
    }
  });

  it('changes only the brightness: every call is the same but for the opacity', () => {
    const logs = [at('flux', 0), at('flux', 2.1), at('tenfold', 4)].map((state) => ({
      state,
      log: draw(drawSky, state, SKY[0]),
    }));
    const shape = ({ log }) => log.filter(([name]) => name !== 'set globalAlpha');
    expect(shape(logs[1])).toEqual(shape(logs[0]));
    expect(shape(logs[2])).toEqual(shape(logs[0]));
    for (const { state, log } of logs) {
      const alphas = calls(log, 'set globalAlpha').map(([v]) => v);
      expect(alphas.slice(0, 2)).toEqual([state.stars.a.level, state.stars.b.level]);
      expect(alphas.at(-1)).toBe(1);
      expect(noText(log)).toBe(true);
    }
  });
});

describe('SIM-007 the view with distances (SIM-007.2, .6)', () => {
  it('puts the observer left and each star on its own lane, farther to the right', () => {
    for (const size of SPACE) {
      const l = distanceLayout(at('double'), size);
      expect(l.observer.x).toBeLessThan(l.axis.from);
      expect(l.stars.map((s) => s.name)).toEqual(['a', 'b']);
      const [a, b] = l.stars;
      expect(a.y).toBeLessThan(b.y);
      expect(b.x).toBeGreaterThan(a.x);
      expect(a.radius).toBe(b.radius);
    }
  });

  it('has a logarithmic axis: equal ratios of distance, equal steps', () => {
    const l = distanceLayout(at('equal'), SPACE[1]);
    expect(l.ticks.map((t) => t.distance)).toEqual([500, 1000, 2000, 5000, 10000, 20000]);
    const x = (d) => l.ticks.find((t) => t.distance === d).x;
    expect(x(500)).toBeCloseTo(l.axis.from, 9);
    expect(x(20000)).toBeCloseTo(l.axis.to, 9);
    expect(x(2000) - x(1000)).toBeCloseTo(x(1000) - x(500), 9);
    expect(x(20000) - x(10000)).toBeCloseTo(x(2000) - x(1000), 9);
    expect(l.stars[0].x).toBeCloseTo(x(1000), 9);
  });

  it('keeps every star in frame, and a marker never changes size', () => {
    for (const size of SPACE) {
      for (const state of [wide, at('tenfold'), at('flux', 3)]) {
        for (const star of distanceLayout(state, size).stars) {
          expect(star.x - star.radius).toBeGreaterThan(0);
          expect(star.x + star.radius).toBeLessThan(size.width);
          expect(star.y).toBeGreaterThan(0);
          expect(star.y).toBeLessThan(size.height);
          expect(star.radius).toBe(6);
        }
      }
    }
  });

  it('does not move while time runs', () => {
    expect(draw(drawDistance, at('flux', 33), SPACE[0])).toEqual(
      draw(drawDistance, at('flux', 0), SPACE[0]),
    );
  });

  it('names the observer and both stars, and draws no text', () => {
    const { labels } = distanceLayout(at('flux'), SPACE[0]);
    expect(labels.map((l) => [l.name, l.side])).toEqual([
      ['observer', 'below'],
      ['a', 'above'],
      ['b', 'above'],
    ]);
    const log = draw(drawDistance, at('flux'), SPACE[0]);
    expect(noText(log)).toBe(true);
    expect(calls(log, 'set fillStyle').flat()).toEqual(
      expect.arrayContaining([STAR_COLOURS.a, STAR_COLOURS.b]),
    );
  });
});

describe('SIM-007 the chart of both light curves (SIM-007.11)', () => {
  it('has time across, 0 to 120 days, and brighter upward', () => {
    for (const size of CHARTS) {
      const l = chartLayout(at('tenfold'), size);
      expect(l.x(0)).toBe(l.plot.left);
      expect(l.x(RUN)).toBeCloseTo(l.plot.right, 9);
      expect(l.y(4)).toBe(l.plot.top);
      expect(l.y(12)).toBeCloseTo(l.plot.bottom, 9);
      expect(l.xTicks.map((t) => t.days)).toEqual([0, 20, 40, 60, 80, 100, 120]);
      expect(l.yTicks.map((t) => t.magnitude)).toEqual([4, 6, 8, 10, 12]);
    }
  });

  it('takes its ticks from a widened axis', () => {
    expect([wide.axis.bright, wide.axis.faint]).toEqual([2, 15]);
    expect(chartLayout(wide, CHARTS[0]).yTicks.map((t) => t.magnitude)).toEqual([
      2, 4, 6, 8, 10, 12, 14,
    ]);
  });

  it('marks the present on both curves, in step, with A above its point and B below', () => {
    const state = at('periods', 17.3);
    const l = chartLayout(state, CHARTS[1]);
    expect(l.cursor).toBeCloseTo(l.x(state.time), 9);
    for (const [i, key] of ['a', 'b'].entries()) {
      expect(l.points[i].x).toBe(l.cursor);
      expect(l.points[i].y).toBeCloseTo(l.y(state.stars[key].apparentNow), 9);
    }
    expect(l.labels.map((label) => [label.name, label.side])).toEqual([
      ['a', 'above'],
      ['b', 'below'],
    ]);
    expect(named(l.labels).a.y).toBe(l.points[0].y);
  });

  it('samples each curve by the model, finely enough for the shortest period', () => {
    const state = computeState({ periodA: 2, periodB: 60, time: 30 * DAY });
    const l = chartLayout(state, CHARTS[0]);
    for (const [i, key] of ['a', 'b'].entries()) {
      const curve = l.curves[i];
      expect(curve.length).toBeGreaterThanOrEqual(1441);
      expect(curve[0].x).toBe(l.plot.left);
      expect(curve.at(-1).x).toBeCloseTo(l.plot.right, 9);
      expect(curve[360].y).toBeCloseTo(l.y(magnitudeAt(state.stars[key], RUN / 4)), 9);
    }
  });

  it('keeps both curves inside the plot for every preset and at the extremes', () => {
    for (const state of [...PRESETS.map((p) => at(p)), wide]) {
      for (const size of CHARTS) {
        const l = chartLayout(state, size);
        for (const point of l.curves.flat()) {
          expect(point.y).toBeGreaterThanOrEqual(l.plot.top - 1e-9);
          expect(point.y).toBeLessThanOrEqual(l.plot.bottom + 1e-9);
        }
      }
    }
  });

  it('draws each curve faint over the run and bright up to now, B dashed, and no text', () => {
    const log = draw(drawChart, at('flux', 60), CHARTS[1]);
    expect(noText(log)).toBe(true);
    expect(calls(log, 'set strokeStyle').flat()).toEqual(
      expect.arrayContaining([STAR_COLOURS.a, STAR_COLOURS.b]),
    );
    expect(calls(log, 'setLineDash').some(([dash]) => dash.length === 2)).toBe(true);
    expect(calls(log, 'clip')).toHaveLength(2);
    const later = draw(drawChart, at('flux', 90), CHARTS[1]);
    expect(later).not.toEqual(log);
    expect(draw(drawChart, at('flux', 60), CHARTS[1])).toEqual(log);
  });
});
