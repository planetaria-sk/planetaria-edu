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
// Both stars bright enough to leave the usual magnitudes, and alike: one band, widened.
const widest = computeState({ periodA: 60, distanceA: 500, periodB: 60, distanceB: 500 });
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

// Owner review 2026-12-05 (chore c10): what is drawn, not only the state, must pulse visibly. The
// opacity the sky is drawn at, at the faintest and at the brightest light of each star.
describe('SIM-007 the sky: the pulsation is drawn at a minimum contrast (SIM-007.10)', () => {
  const drawnAt = (preset, time) =>
    calls(
      draw(drawSky, computeState({ ...presetParameters(preset), time }), SKY[1]),
      'set globalAlpha',
    )
      .slice(0, 2)
      .map(([alpha]) => alpha);
  it.each(PRESETS)('differs by at least 0.4 and by a factor of 1.5 at the %s preset', (preset) => {
    const lows = [Infinity, Infinity];
    const highs = [0, 0];
    for (let i = 0; i < 600; i++) {
      drawnAt(preset, (i / 600) * 60 * DAY).forEach((alpha, k) => {
        lows[k] = Math.min(lows[k], alpha);
        highs[k] = Math.max(highs[k], alpha);
      });
    }
    for (const k of [0, 1]) {
      expect(highs[k] - lows[k]).toBeGreaterThanOrEqual(0.4);
      expect(highs[k] / lows[k]).toBeGreaterThanOrEqual(1.5);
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
    expect(l.ticks.map((t) => t.distance)).toEqual([500, 1000, 10000, 100000, 1000000]);
    const x = (d) => l.ticks.find((t) => t.distance === d).x;
    expect(x(500)).toBeCloseTo(l.axis.from, 9);
    expect(x(1e6)).toBeCloseTo(l.axis.to, 9);
    // Every decade is one step of the same length.
    expect(x(1e5) - x(1e4)).toBeCloseTo(x(1e6) - x(1e5), 9);
    expect(x(1e4) - x(1e3)).toBeCloseTo(x(1e5) - x(1e4), 9);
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
      ['milkyWay', 'below'],
      ['smc', 'below'],
      ['andromeda', 'below'],
    ]);
    const log = draw(drawDistance, at('flux'), SPACE[0]);
    expect(noText(log)).toBe(true);
    expect(calls(log, 'set fillStyle').flat()).toEqual(
      expect.arrayContaining([STAR_COLOURS.a, STAR_COLOURS.b]),
    );
  });
});

describe('SIM-007 the map of three places (SIM-007.2, owner 2026-12-06)', () => {
  const SIZES = [SPACE[0], SPACE[1], { width: 560, height: 190 }];

  it('draws the Milky Way with the Sun at the left, the Clouds between, Andromeda at the right', () => {
    for (const size of SIZES) {
      const { places, observer, axis } = distanceLayout(at('andromeda'), size);
      expect(places.milkyWay.left).toBeLessThanOrEqual(observer.x);
      expect(places.milkyWay.right).toBeLessThan(places.smc.x);
      expect(places.smc.x).toBeLessThan(places.andromeda.x);
      expect(places.milkyWay.right).toBeLessThan(places.smc.x - places.smc.radius);
      expect(places.smc.x + places.smc.radius).toBeLessThan(
        places.andromeda.x - places.andromeda.radiusX,
      );
      expect(places.andromeda.x + places.andromeda.radiusX).toBeLessThan(size.width);
      expect(places.milkyWay.left).toBeGreaterThanOrEqual(0);
      expect(axis.to).toBeGreaterThan(places.andromeda.x);
    }
  });

  it('puts each place at its published distance on the one logarithmic scale', () => {
    const l = distanceLayout(at('andromeda'), SPACE[1]);
    const x = (d) =>
      l.axis.from + (Math.log10(d / 500) / Math.log10(1e6 / 500)) * (l.axis.to - l.axis.from);
    expect(l.places.smc.x).toBeCloseTo(x(62440), 9);
    expect(l.places.andromeda.x).toBeCloseTo(x(765000), 9);
    expect(l.places.milkyWay.right).toBeCloseTo(x(25000), 9);
  });

  it('puts B in the place it is in, and keeps A in the Milky Way', () => {
    for (const size of SIZES) {
      for (const [preset, place] of [
        ['equal', 'milkyWay'],
        ['smc', 'smc'],
        ['andromeda', 'andromeda'],
        ['v1', 'andromeda'],
      ]) {
        const l = distanceLayout(at(preset), size);
        const [a, b] = l.stars;
        expect(a.x).toBeLessThan(l.places.milkyWay.right);
        const centre = l.places[place].x;
        if (place === 'milkyWay') expect(b.x).toBeLessThan(l.places.milkyWay.right);
        else expect(Math.abs(b.x - centre)).toBeLessThan(0.5);
      }
    }
  });

  it('draws the places as shapes, with no text and no picture', () => {
    const log = draw(drawDistance, at('andromeda'), SPACE[1]);
    expect(noText(log)).toBe(true);
    expect(log.some(([name]) => name === 'drawImage')).toBe(false);
    expect(calls(log, 'ellipse').length).toBeGreaterThanOrEqual(3);
  });

  it('is a function of the state alone: the same picture at every time', () => {
    expect(draw(drawDistance, at('andromeda', 41), SPACE[0])).toEqual(
      draw(drawDistance, at('andromeda', 0), SPACE[0]),
    );
  });
});

describe('SIM-007 the chart of both light curves (SIM-007.11)', () => {
  it('has time across, 0 to 120 days, and brighter upward', () => {
    for (const size of CHARTS) {
      const l = chartLayout(at('double'), size);
      expect(l.x(0)).toBe(l.plot.left);
      expect(l.x(RUN)).toBeCloseTo(l.plot.right, 9);
      expect(l.y(4)).toBe(l.plot.top);
      expect(l.y(12)).toBeCloseTo(l.plot.bottom, 9);
      expect(l.xTicks.map((t) => t.days)).toEqual([0, 20, 40, 60, 80, 100, 120]);
      expect(l.yTicks.map((t) => t.magnitude)).toEqual([4, 6, 8, 10, 12]);
    }
  });

  it('takes its ticks from a widened axis', () => {
    expect([widest.axis.bright, widest.axis.faint]).toEqual([2, 12]);
    expect(chartLayout(widest, CHARTS[0]).yTicks.map((t) => t.magnitude)).toEqual([
      2, 4, 6, 8, 10, 12,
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
      expect(curve[360].y).toBeCloseTo(l.y(magnitudeAt(state.stars[key], RUN / 4), key), 9);
    }
  });

  it('keeps both curves inside the plot for every preset and at the extremes', () => {
    for (const state of [...PRESETS.map((p) => at(p)), wide, widest]) {
      for (const size of CHARTS) {
        const l = chartLayout(state, size);
        for (const point of l.curves.flat()) {
          expect(point.y).toBeGreaterThanOrEqual(l.plot.top - 1e-9);
          expect(point.y).toBeLessThanOrEqual(l.plot.bottom + 1e-9);
        }
      }
    }
  });

  describe('the broken axis (owner, 2026-12-06)', () => {
    const BROKEN = ['tenfold', 'smc', 'andromeda', 'v1'];
    const SWING = 12;

    it('draws one band, as before, while the means are close', () => {
      for (const preset of ['equal', 'double', 'periods', 'flux']) {
        const l = chartLayout(at(preset), CHARTS[1]);
        expect(l.bands).toEqual([]);
        expect(l.break).toBeNull();
      }
    });

    it('draws two bands, brighter star on top, with the same scale in magnitudes per px', () => {
      for (const preset of BROKEN) {
        for (const size of CHARTS) {
          const state = at(preset);
          const l = chartLayout(state, size);
          expect(l.bands).toHaveLength(2);
          const [top, low] = l.bands;
          expect(top.name).toBe(state.axis.bands[0].name);
          expect(top.top).toBe(l.plot.top);
          expect(low.bottom).toBeCloseTo(l.plot.bottom, 9);
          const pxPerMag = (band) => (band.bottom - band.top) / (band.to - band.from);
          expect(pxPerMag(top)).toBeCloseTo(pxPerMag(low), 9);
          // A visible break between them.
          expect(low.top - top.bottom).toBeGreaterThanOrEqual(14);
          expect(l.break.y).toBeCloseTo((top.bottom + low.top) / 2, 9);
          expect(l.break.difference).toBeCloseTo(state.axis.difference, 9);
          // Each band's own magnitudes, from its own edge, up the same way.
          expect(l.y(top.from, top.name)).toBeCloseTo(top.top, 9);
          expect(l.y(low.to, low.name)).toBeCloseTo(low.bottom, 9);
        }
      }
    });

    it('has tick labels in each band, whole magnitudes inside it', () => {
      for (const preset of BROKEN) {
        const l = chartLayout(at(preset), CHARTS[1]);
        for (const band of l.bands) {
          const own = l.yTicks.filter((t) => t.band === band.name);
          expect(own.length).toBeGreaterThanOrEqual(2);
          for (const t of own) {
            expect(Number.isInteger(t.magnitude)).toBe(true);
            expect(t.y).toBeGreaterThanOrEqual(band.top - 1e-9);
            expect(t.y).toBeLessThanOrEqual(band.bottom + 1e-9);
          }
        }
      }
    });

    it('keeps each curve inside its own band', () => {
      for (const preset of BROKEN) {
        for (const size of CHARTS) {
          const l = chartLayout(at(preset), size);
          for (const [i, name] of ['a', 'b'].entries()) {
            const band = l.bands.find((b) => b.name === name);
            for (const point of l.curves[i]) {
              expect(point.y).toBeGreaterThanOrEqual(band.top - 1e-9);
              expect(point.y).toBeLessThanOrEqual(band.bottom + 1e-9);
            }
          }
        }
      }
    });

    it('draws a swing of each curve of at least 12 px at every preset and size', () => {
      for (const preset of PRESETS) {
        for (const size of CHARTS) {
          const l = chartLayout(at(preset), size);
          for (const curve of l.curves) {
            const ys = curve.map((p) => p.y);
            expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThanOrEqual(SWING);
          }
        }
      }
    });

    it('does not change with the time, and the marker of each star stays in its band', () => {
      const first = chartLayout(at('andromeda', 0), CHARTS[1]);
      const later = chartLayout(at('andromeda', 77), CHARTS[1]);
      expect(later.bands).toEqual(first.bands);
      expect(later.yTicks).toEqual(first.yTicks);
      expect(later.break).toEqual(first.break);
      for (const [i, name] of ['a', 'b'].entries()) {
        const band = later.bands.find((b) => b.name === name);
        expect(later.points[i].y).toBeGreaterThanOrEqual(band.top - 1e-9);
        expect(later.points[i].y).toBeLessThanOrEqual(band.bottom + 1e-9);
      }
    });

    it('draws the break as shapes, no text, and the two bands as separate axes', () => {
      const log = draw(drawChart, at('andromeda', 40), CHARTS[1]);
      expect(noText(log)).toBe(true);
      expect(draw(drawChart, at('andromeda', 40), CHARTS[1])).toEqual(log);
      expect(log.length).toBeGreaterThan(draw(drawChart, at('double', 40), CHARTS[1]).length - 1);
    });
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
