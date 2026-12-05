import { describe, it, expect } from 'vitest';
import {
  CHART,
  COLOURS,
  SOLAR,
  chartLayout,
  drawChart,
  drawGalaxy,
  drawSolar,
  galaxyLayout,
  solarLayout,
} from '../../../site/lib/render/galaxy-scene.js';
import { MEGAYEAR, computeState } from '../../../site/lib/core/galaxy-state.js';
import { PLANETS } from '../../../site/lib/physics/galaxy-rotation.js';
import { ASTRONOMICAL_UNIT } from '../../../site/lib/physics/constants.js';
import { recorder } from '../_helpers/recorder.js';

const SIZES = [
  { width: 330, height: 240 },
  { width: 560, height: 330 },
];
const state = (extra = {}) => computeState({ offset: 0, ...extra });
const draw = (drawing, ...args) => {
  const { ctx, log } = recorder();
  drawing(ctx, ...args);
  return log;
};
const values = (log, name) => log.filter(([n]) => n === `set ${name}`).map(([, v]) => v);
const noText = (log) => !log.some(([n]) => n === 'fillText' || n === 'strokeText');

describe('SIM-012 the chart of the galaxy (SIM-012.3, .5, .6)', () => {
  it('has fixed axes: 0 to 30 kpc and 0 to 220 km/s, for every amount', () => {
    expect(CHART).toMatchObject({ rMax: 30, vMax: 220 });
    for (const size of SIZES) {
      const a = chartLayout(state({ amount: 0 }), size);
      const b = chartLayout(state({ amount: 2 }), size);
      expect(b.plot).toEqual(a.plot);
      expect(b.ticks).toEqual(a.ticks);
      expect(a.ticks.x.map((t) => t.value)).toEqual([0, 5, 10, 15, 20, 25, 30]);
      expect(a.ticks.y.map((t) => t.value)).toEqual([0, 50, 100, 150, 200]);
      expect(a.ticks.x[0].x).toBe(a.plot.left);
      expect(a.ticks.x[6].x).toBeCloseTo(a.plot.right, 9);
      expect(a.ticks.y[0].y).toBe(a.plot.bottom);
    }
  });

  it('keeps every curve inside the plot at every amount', () => {
    for (let amount = 0; amount <= 2; amount += 0.25) {
      for (const size of SIZES) {
        const l = chartLayout(state({ amount }), size);
        for (const points of [l.disc, l.halo, l.total, l.fit]) {
          for (const p of points) {
            expect(p.x).toBeGreaterThanOrEqual(l.plot.left);
            expect(p.x).toBeLessThanOrEqual(l.plot.right + 1e-9);
            expect(p.y).toBeGreaterThanOrEqual(l.plot.top);
            expect(p.y).toBeLessThanOrEqual(l.plot.bottom);
          }
        }
      }
    }
  });

  it('names each curve at a fixed distance, and not the halo of no halo (PL-4.7)', () => {
    const names = (amount) => chartLayout(state({ amount }), SIZES[1]).labels.map((a) => a.name);
    expect(names(1)).toEqual(['disc', 'halo', 'total', 'fit']);
    expect(names(0)).toEqual(['disc', 'total', 'fit']);
    const sides = new Map();
    for (let amount = 0.05; amount <= 2; amount += 0.05) {
      const l = chartLayout(state({ amount }), SIZES[1]);
      for (const a of l.labels) {
        const key = `${a.side} ${a.radius} ${a.x.toFixed(6)}`;
        sides.set(a.name, (sides.get(a.name) ?? new Set()).add(key));
      }
    }
    for (const set of sides.values()) expect(set.size).toBe(1);
  });

  it('draws the published fit dashed at every amount, and the chosen distance', () => {
    for (const amount of [0, 1, 2]) {
      const log = draw(drawChart, state({ amount }), SIZES[1]);
      expect(values(log, 'strokeStyle')).toContain(COLOURS.fit);
      expect(log.some(([n, v]) => n === 'setLineDash' && v.length > 0)).toBe(true);
      expect(noText(log)).toBe(true);
    }
    const with0 = draw(drawChart, state({ amount: 0 }), SIZES[1]);
    expect(values(with0, 'strokeStyle')).not.toContain(COLOURS.halo);
    const l = chartLayout(state({ distance: 15 }), SIZES[1]);
    expect(l.chosen.x).toBeCloseTo((l.plot.left + l.plot.right) / 2, 9);
  });
});

describe('SIM-012 the chart of the Solar System (SIM-012.4)', () => {
  it('has its own axes, au and km/s, with the eight planets on or near 1/sqrt(r)', () => {
    expect(SOLAR).toMatchObject({ rMax: 32, vMax: 55 });
    for (const size of [
      { width: 330, height: 170 },
      { width: 860, height: 190 },
    ]) {
      const l = solarLayout(size);
      expect(l.planets.map((p) => p.name)).toEqual(PLANETS.map((p) => p.key));
      l.planets.forEach((p, i) => {
        const au = PLANETS[i].distance / ASTRONOMICAL_UNIT;
        expect((p.x - l.plot.left) / (l.plot.right - l.plot.left)).toBeCloseTo(au / 32, 9);
        expect((l.plot.bottom - p.y) / (l.plot.bottom - l.plot.top)).toBeCloseTo(
          PLANETS[i].speed / 1000 / 55,
          9,
        );
        expect(p.x).toBeLessThan(l.plot.right);
        expect(p.y).toBeGreaterThan(l.plot.top);
      });
      expect(l.curve.length).toBeGreaterThan(50);
      for (const q of l.curve) expect(q.y).toBeGreaterThanOrEqual(l.plot.top);
      expect(l.labels.map((a) => a.name)).toEqual(PLANETS.map((p) => p.key));
    }
    const log = draw(drawSolar, { width: 600, height: 180 });
    expect(log.filter(([n]) => n === 'arc').length).toBe(8);
    expect(noText(log)).toBe(true);
  });
});

describe('SIM-012 the galaxy from above (SIM-012.1, .9)', () => {
  const square = { width: 320, height: 320 };

  it('places the markers at their distance and angle, 31 kpc to the edge', () => {
    const s = state({ offset: 200 * MEGAYEAR });
    const l = galaxyLayout(s, square);
    expect(l.scale).toBeCloseTo(160 / 32, 9);
    s.markers.forEach((m, i) => {
      // Angle 0 is up, and the markers turn anticlockwise.
      expect(l.markers[i].x).toBeCloseTo(160 - Math.sin(m.angle) * m.radius * l.scale, 9);
      expect(l.markers[i].y).toBeCloseTo(160 - Math.cos(m.angle) * m.radius * l.scale, 9);
    });
    expect(Math.hypot(l.chosen.x - 160, l.chosen.y - 160)).toBeCloseTo(20 * l.scale, 9);
  });

  it('turns the illustrative stars at the speeds of the total curve, and no spiral arms', () => {
    const a = galaxyLayout(state(), square);
    const b = galaxyLayout(state({ offset: 100 * MEGAYEAR }), square);
    const none = galaxyLayout(state({ offset: 100 * MEGAYEAR, amount: 0 }), square);
    expect(a.stars.length).toBeGreaterThan(300);
    expect(b.stars.length).toBe(a.stars.length);
    a.stars.forEach((star, i) => {
      expect(Math.hypot(b.stars[i].x - 160, b.stars[i].y - 160)).toBeCloseTo(
        Math.hypot(star.x - 160, star.y - 160),
        9,
      );
    });
    expect(b.stars).not.toEqual(a.stars);
    expect(none.stars).not.toEqual(b.stars);
    expect(galaxyLayout(state(), square).stars).toEqual(a.stars);
  });

  it('keeps everything in frame and the names at one offset', () => {
    for (let t = 0; t <= 2000; t += 130) {
      const l = galaxyLayout(state({ offset: t * MEGAYEAR, distance: 30 }), square);
      for (const p of [...l.markers, ...l.stars, l.chosen]) {
        expect(p.x).toBeGreaterThan(0);
        expect(p.x).toBeLessThan(320);
        expect(p.y).toBeGreaterThan(0);
        expect(p.y).toBeLessThan(320);
      }
      // The chosen marker has no name of its own: near the edge there is no room for one at a
      // fixed offset. It is told apart by its ring, and the note under the view says so.
      expect(l.labels.map((a) => [a.name, a.side])).toEqual([['centre', 'lowerRight']]);
    }
  });

  it('draws the markers, the chosen one ringed, the same for the same state', () => {
    const log = draw(drawGalaxy, state(), square);
    expect(values(log, 'strokeStyle')).toContain(COLOURS.chosen);
    expect(draw(drawGalaxy, state(), square)).toEqual(log);
    expect(noText(log)).toBe(true);
  });
});

/** The strokes of a recording: colour, width, dash and the points of the path. */
function strokes(log) {
  const out = [];
  let colour;
  let width;
  let dash = [];
  let points = [];
  for (const [name, a, b] of log) {
    if (name === 'set strokeStyle') colour = a;
    else if (name === 'set lineWidth') width = a;
    else if (name === 'setLineDash') dash = a;
    else if (name === 'beginPath') points = [];
    else if (name === 'moveTo' || name === 'lineTo') points.push({ x: a, y: b });
    else if (name === 'stroke') out.push({ colour, width, dash, points });
  }
  return out;
}

describe('SIM-012 what the chart really draws (SIM-012.3, .5, .7)', () => {
  const size = SIZES[1];

  it('strokes each curve through its points, at every amount', () => {
    for (const amount of [0, 0.5, 1, 2]) {
      const s = state({ amount });
      const l = chartLayout(s, size);
      const drawn = strokes(draw(drawChart, s, size));
      const of = (colour) => drawn.filter((d) => d.colour === colour && d.points.length > 2);
      expect(of(COLOURS.disc).map((d) => d.points)).toEqual([l.disc]);
      expect(of(COLOURS.total).map((d) => d.points)).toEqual([l.total]);
      expect(of(COLOURS.halo).map((d) => d.points)).toEqual(amount === 0 ? [] : [l.halo]);
      expect(of(COLOURS.fit).map((d) => d.points)).toEqual([l.fit]);
      expect(of(COLOURS.fit)[0].dash.length).toBeGreaterThan(0);
      for (const colour of [COLOURS.disc, COLOURS.total]) expect(of(colour)[0].dash).toEqual([]);
    }
  });

  it('leaves the visible matter to be seen where the total lies on it', () => {
    const drawn = strokes(draw(drawChart, state({ amount: 0 }), size));
    const at = (colour) => drawn.findIndex((d) => d.colour === colour && d.points.length > 2);
    expect(at(COLOURS.disc)).toBeGreaterThan(at(COLOURS.total));
    expect(drawn[at(COLOURS.disc)].width).toBeLessThan(drawn[at(COLOURS.total)].width);
  });

  it('hangs each name on its own curve', () => {
    for (const amount of [0.5, 2]) {
      const l = chartLayout(state({ amount }), size);
      for (const a of l.labels) {
        const on = l[a.name].find((p) => Math.abs(p.x - a.x) < 1e-6);
        expect(on?.y, a.name).toBeCloseTo(a.y, 6);
      }
    }
  });

  it('draws a dot for every marker of the galaxy, where the layout puts it', () => {
    const s = state({ offset: 300 * MEGAYEAR });
    const l = galaxyLayout(s, { width: 320, height: 320 });
    const arcs = draw(drawGalaxy, s, { width: 320, height: 320 }).filter(([n]) => n === 'arc');
    for (const m of l.markers) {
      expect(arcs.some(([, x, y, r]) => x === m.x && y === m.y && r > 3)).toBe(true);
    }
  });
});
