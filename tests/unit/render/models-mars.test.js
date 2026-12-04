import { describe, it, expect } from 'vitest';
import {
  GEO_HALF_EXTENT,
  HELIO_HALF_EXTENT,
  createProjection,
  drawGeoScene,
  drawHelioScene,
  geoLayout,
  helioLayout,
} from '../../../site/lib/render/models-orbit-scene.js';
import {
  SKY_FIELD,
  SKY_GUTTER,
  bandHeight,
  drawSkyScene,
  skyLayout,
} from '../../../site/lib/render/models-sky-scene.js';
import { computeState } from '../../../site/lib/core/models-state.js';
import { placeFixed } from '../../../site/lib/render/fixed-label.js';
import { generateStars } from '../../../site/lib/render/starfield.js';
import { DAY } from '../_helpers/orbit.js';
import { recorder } from '../_helpers/recorder.js';

const A_EARTH = 149.598e9;
const A_MARS = 227.956e9;
const SQUARES = [358, 430, 560].map((size) => ({ width: size, height: size }));
/** From the narrowest column of the wide window to one model alone, and the phone. */
const SKIES = [
  { width: 250, height: 200 },
  { width: 400, height: 260 },
  { width: 332, height: 300 },
  { width: 358, height: 320 },
  { width: 736, height: 340 },
  { width: 1200, height: 320 },
];
/** Boxes at least as large as the words at the small size: short names, long names. */
const labelBox = (name) => ({
  width: ['sun', 'earth', 'mars'].includes(name) ? 40 : 70,
  height: 18,
});
const DAYS = Array.from({ length: 301 }, (_, i) => i);
const state = (days, extra = {}) => computeState({ offset: days * DAY, ...extra });

/** The direction of a segment on the screen as a direction in the plane of the model, rad. */
const heading = ({ from, to }) => Math.atan2(from.y - to.y, to.x - from.x);
/** The middle of the chart of a sky view: it stands right of the numbers of the time axis. */
const skyMiddle = (size) => (size.width + SKY_GUTTER) / 2;
/** The direction a point of the sky view stands for, rad. */
const skyDirection = (x, size) =>
  ((skyMiddle(size) - x) / (size.width - SKY_GUTTER)) * SKY_FIELD.direction;
const MODELS = ['helio', 'geo'];
const inside = (q, size) => q.x >= 0 && q.y >= 0 && q.x <= size.width && q.y <= size.height;

const draw = (paint, s, size) => {
  const { ctx, log } = recorder();
  const stars = generateStars({ seed: 1, ...size, count: 20 });
  paint(ctx, s, size, stars);
  return log;
};

describe('model views: projection and scale', () => {
  it('puts its centre in the middle, x to the right, y upwards', () => {
    const p = createProjection(2, { width: 400, height: 400 });
    expect(p.toScreen([0, 0])).toEqual({ x: 200, y: 200 });
    expect(p.toScreen([2, 2])).toEqual({ x: 400, y: 0 });
  });

  it('has a half extent that holds every circle of its model', () => {
    expect(HELIO_HALF_EXTENT).toBeCloseTo(1.25 * A_MARS, -3);
    expect(GEO_HALF_EXTENT).toBeCloseTo(1.2 * (A_MARS + A_EARTH), -3);
  });

  it('draws circles and positions to scale, with enlarged bodies, all inside the view', () => {
    for (const size of SQUARES) {
      for (const days of [0, 100, 150, 220, 300]) {
        const s = state(days);
        const helio = helioLayout(s, size);
        const geo = geoLayout(s, size);
        const hp = createProjection(HELIO_HALF_EXTENT, size);
        const gp = createProjection(GEO_HALF_EXTENT, size);
        expect(helio.sun).toMatchObject(hp.toScreen([0, 0]));
        expect(helio.earth).toMatchObject(hp.toScreen(s.helio.earth));
        expect(helio.planet).toMatchObject(hp.toScreen(s.helio.planet));
        expect(geo.earth).toMatchObject(gp.toScreen([0, 0]));
        expect(geo.sun).toMatchObject(gp.toScreen(s.geo.sun));
        expect(geo.centre).toMatchObject(gp.toScreen(s.geo.centre));
        expect(geo.planet).toMatchObject(gp.toScreen(s.geo.planet));
        const circles = [
          ...(helio.orbits?.earth ?? []),
          ...(helio.orbits?.planet ?? []),
          ...(geo.sunCircle ?? []),
          ...(geo.deferent ?? []),
          ...(geo.epicycle ?? []),
        ];
        expect(circles.length).toBeGreaterThan(900);
        for (const q of circles) expect(inside(q, size)).toBe(true);
        for (const body of [helio.sun, helio.earth, helio.planet, geo.earth, geo.sun, geo.planet]) {
          expect(body.radius).toBeGreaterThanOrEqual(4);
        }
      }
    }
  });

  it('draws the deferent about the Earth and the epicycle about its centre, in their ratio', () => {
    const size = SQUARES[1];
    const geo = geoLayout(state(130), size);
    const radius = (points, middle) =>
      points?.map((q) => Math.hypot(q.x - middle.x, q.y - middle.y)) ?? [];
    const deferent = radius(geo.deferent, geo.earth);
    const epicycle = radius(geo.epicycle, geo.centre);
    expect(Math.max(...deferent) - Math.min(...deferent)).toBeLessThan(1e-6);
    expect(epicycle[0] / deferent[0]).toBeCloseTo(A_EARTH / A_MARS, 9);
    expect(geo.spoke).toEqual({
      from: { x: geo.centre.x, y: geo.centre.y },
      to: { x: geo.planet.x, y: geo.planet.y },
    });
  });
});

describe('lines of sight (SIM-009.4)', () => {
  // The check that fails if the two models give different directions to Mars.
  it('are parallel in both model views at every moment and agree with the sky view', () => {
    for (const days of DAYS) {
      const s = state(days);
      const helio = helioLayout(s, SQUARES[0]);
      const geo = geoLayout(s, SQUARES[2]);
      expect(heading(helio.sight)).toBeCloseTo(heading(geo.sight), 9);
      expect(heading(helio.sight)).toBeCloseTo(s.directions.helio, 9);
      expect(heading(geo.sight)).toBeCloseTo(s.directions.geo, 9);
      for (const [model, view] of [
        ['helio', helio],
        ['geo', geo],
      ]) {
        const sky = skyLayout(s, SKIES[1], model);
        expect(skyDirection(sky.planet.x, SKIES[1])).toBeCloseTo(heading(view.sight), 9);
      }
    }
  });

  it('run from the Earth through Mars to the edge of the view', () => {
    const size = SQUARES[1];
    for (const days of [0, 150, 300]) {
      const s = state(days);
      for (const layout of [helioLayout(s, size), geoLayout(s, size)]) {
        const { from, to } = layout.sight;
        expect(from).toEqual({ x: layout.earth.x, y: layout.earth.y });
        expect(heading({ from, to: layout.planet })).toBeCloseTo(heading(layout.sight), 9);
        const edge = Math.min(to.x, to.y, size.width - to.x, size.height - to.y);
        expect(edge).toBeCloseTo(0, 6);
        expect(Math.hypot(to.x - from.x, to.y - from.y)).toBeGreaterThan(
          Math.hypot(layout.planet.x - from.x, layout.planet.y - from.y),
        );
      }
    }
  });
});

describe('the backward interval, marked in all three views (SIM-009.5)', () => {
  const size = SQUARES[1];
  const sky = SKIES[1];

  it('is marked in none before the first stationary point', () => {
    const s = state(100);
    expect(helioLayout(s, size).arcs).toBe(null);
    expect(geoLayout(s, size).backward).toBe(null);
    for (const model of MODELS) {
      expect(skyLayout(s, sky, model).trail?.backward).toEqual([]);
      expect(skyLayout(s, sky, model).band?.backward).toEqual([]);
    }
  });

  it('is drawn in all three from the same samples', () => {
    for (const days of [130, 160, 250]) {
      const s = state(days);
      const track = s.backward?.track ?? [];
      const hp = createProjection(HELIO_HALF_EXTENT, size);
      const gp = createProjection(GEO_HALF_EXTENT, size);
      const helio = helioLayout(s, size);
      expect(helio.arcs?.earth).toEqual(track.map((q) => hp.toScreen(q.helio.earth)));
      expect(helio.arcs?.planet).toEqual(track.map((q) => hp.toScreen(q.helio.planet)));
      expect(geoLayout(s, size).backward).toEqual(track.map((q) => gp.toScreen(q.geo.planet)));
      for (const model of MODELS) {
        const strip = skyLayout(s, sky, model);
        expect(strip.trail.backward.map((q) => q.offset)).toEqual(track.map((q) => q.offset));
        expect(strip.band.backward.map((q) => q.offset)).toEqual(track.map((q) => q.offset));
      }
    }
  });

  it('marks the reached instants in all three', () => {
    const s = state(300);
    const kinds = ['station1', 'opposition', 'station2'];
    const skies = MODELS.map((model) => skyLayout(s, sky, model));
    for (const layout of [helioLayout(s, size), geoLayout(s, size), ...skies]) {
      expect(layout.markers.map((m) => m.kind)).toEqual(kinds);
    }
  });
});

describe('the trace of Mars about the Earth (SIM-009.6)', () => {
  const size = SQUARES[1];

  it('is the computed path up to now, only while the switch is on', () => {
    expect(geoLayout(state(200), size).trace).toBe(null);
    const s = state(200, { trace: true });
    const p = createProjection(GEO_HALF_EXTENT, size);
    expect(geoLayout(s, size).trace).toEqual(s.track.map((q) => p.toScreen(q.geo.planet)));
    expect(geoLayout(state(0, { trace: true }), size).trace).toHaveLength(1);
  });

  it('keeps the backward part marked with the switch off, and stays inside the view', () => {
    expect(geoLayout(state(200), size).backward?.length).toBeGreaterThan(60);
    for (const view of SQUARES) {
      for (const q of geoLayout(state(300, { trace: true }), view).trace ?? [null]) {
        expect(q && inside(q, view)).toBe(true);
      }
    }
  });
});

describe('sky view', () => {
  const size = SKIES[1];
  const at = (days, view = size, model = 'helio') => skyLayout(state(days), view, model);

  // A16: a wider field than the 90 degrees of the first checkpoint.
  it('has a band of sky above a chart of the trail, 110 degrees wide', () => {
    expect((SKY_FIELD.direction * 180) / Math.PI).toBeCloseTo(110, 9);
    for (const view of SKIES) {
      const l = at(150, view);
      expect(bandHeight(view)).toBeCloseTo(0.3 * view.height, 9);
      expect(l.planet.y).toBeLessThan(bandHeight(view));
      expect(l.chart.top).toBeGreaterThan(bandHeight(view));
      expect(l.chart.bottom).toBeLessThan(view.height);
      expect(l.planet.x).toBeCloseTo(skyMiddle(view), 9);
    }
  });

  it('lets longitude grow to the left and, below the band, time upwards', () => {
    const early = at(20);
    const later = at(80);
    expect(later.planet.x).toBeLessThan(early.planet.x);
    expect(later.point.y).toBeLessThan(early.point.y);
    expect(later.point.x).toBeCloseTo(later.planet.x, 9);
    expect(later.planet.y).toBe(early.planet.y);
    expect(at(0).point.y).toBeCloseTo(early.chart.bottom, 9);
    expect(at(300).point.y).toBeCloseTo(early.chart.top, 9);
  });

  it('keeps the whole path inside it, clear of the numbers of the time axis', () => {
    for (const view of SKIES) {
      for (const days of DAYS) {
        const l = at(days, view);
        expect(inside(l.planet, view)).toBe(true);
        for (const body of [l.planet, l.point]) {
          expect(body.x - body.radius).toBeGreaterThan(SKY_GUTTER);
          expect(body.x + body.radius).toBeLessThan(view.width);
        }
        expect(inside(l.point, view)).toBe(true);
      }
    }
  });

  it('draws the trail in forward parts and one backward part that meet', () => {
    const l = at(300);
    expect(l.trail.forward).toHaveLength(2);
    expect(l.trail.forward[0].at(-1)).toEqual(l.trail.backward[0]);
    expect(l.trail.forward[1][0]).toEqual(l.trail.backward.at(-1));
    expect(l.band.forward).toHaveLength(2);
  });

  // A15: the test that proves each chart is drawn from its own model.
  it('draws each chart from its own model: a change to one model moves that chart alone', () => {
    const s = state(300);
    for (const [changed, kept] of [MODELS, [...MODELS].reverse()]) {
      const shift = (q) => ({
        ...q,
        directions: { ...q.directions, [changed]: q.directions[changed] + 0.1 },
      });
      const other = { ...shift(s), track: s.track.map(shift), markers: s.markers.map(shift) };
      other.backward = { ...s.backward, track: s.backward.track.map(shift) };
      expect(skyLayout(other, size, kept)).toEqual(skyLayout(s, size, kept));
      const before = skyLayout(s, size, changed);
      const after = skyLayout(other, size, changed);
      const pairs = [
        [before.planet, after.planet],
        [before.point, after.point],
        [before.markers[0], after.markers[0]],
        [before.trail.forward[0][0], after.trail.forward[0][0]],
        [before.trail.backward[0], after.trail.backward[0]],
        [before.band.backward[0], after.band.backward[0]],
      ];
      for (const [a, b] of pairs) expect(a.x - b.x).toBeGreaterThan(0.1);
    }
  });

  it('numbers the direction every 15 degrees from the opposition', () => {
    const { ticks } = at(0);
    expect(ticks.direction.map((t) => t.value)).toEqual([-30, -15, 0, 15, 30]);
    expect(ticks.direction[2].x).toBeCloseTo(skyMiddle(size), 9);
    expect(ticks.direction[4].x).toBeLessThan(ticks.direction[0].x);
  });

  // A16: fewer numbers on low windows.
  it('numbers the time every 50 days, and every 100 days where the chart is low', () => {
    const days = (view) => at(0, view).ticks.days.map((t) => t.value);
    expect(days({ width: 400, height: 260 })).toEqual([0, 50, 100, 150, 200, 250, 300]);
    expect(days({ width: 400, height: 190 })).toEqual([0, 100, 200, 300]);
  });
});

describe('labels keep one fixed position (label rule)', () => {
  const views = [
    ['helio', helioLayout, SQUARES, ['sun below', 'earth below', 'mars above']],
    [
      'geo',
      geoLayout,
      SQUARES,
      ['earth below', 'sun below', 'mars above', 'epicycle left', 'deferent above'],
    ],
    ...MODELS.map((model) => [
      `sky of ${model}`,
      (s, size) => skyLayout(s, size, model),
      SKIES,
      ['mars above', 'station1 left', 'opposition aboveEnd', 'station2 right'],
    ]),
  ];

  it.each(views)('%s: stated sides, constant offsets over a run, inside the view', (...view) => {
    const [, layout, sizes, sides] = view;
    for (const size of sizes) {
      const offsets = new Map();
      for (const days of DAYS) {
        const l = layout(state(days), size);
        const labels = l.labels ?? [];
        if (days === 300) expect(labels.map((x) => `${x.name} ${x.side}`)).toEqual(sides);
        for (const label of labels) {
          const box = labelBox(label.name);
          const at = placeFixed(label, box);
          const offset = `${(at.x - label.x).toFixed(6)} ${(at.y - label.y).toFixed(6)}`;
          offsets.set(label.name, (offsets.get(label.name) ?? new Set()).add(offset));
          expect(at.x, `${label.name} ${days}`).toBeGreaterThanOrEqual(0);
          expect(at.y, `${label.name} ${days}`).toBeGreaterThanOrEqual(0);
          expect(at.x + box.width, `${label.name} ${days}`).toBeLessThanOrEqual(size.width);
          expect(at.y + box.height, `${label.name} ${days}`).toBeLessThanOrEqual(size.height);
        }
      }
      expect(offsets.size).toBe(sides.length);
      for (const [name, seen] of offsets) expect(seen.size, name).toBe(1);
    }
  });

  // A16: the name of the deferent stands outside it, that of the epicycle inside it.
  it('anchors the names of the circles above the deferent and inside the epicycle', () => {
    const size = SQUARES[1];
    const l = geoLayout(state(120), size);
    const p = createProjection(GEO_HALF_EXTENT, size);
    const anchor = (name) => l.labels.find((x) => x.name === name);
    expect(anchor('deferent')).toMatchObject({ ...p.toScreen([0, A_MARS]), radius: 0 });
    expect(anchor('epicycle')?.x).toBeCloseTo(Math.max(...l.epicycle.map((q) => q.x)), 3);
    expect(anchor('epicycle')?.y).toBeCloseTo(l.centre.y, 9);
    for (const view of [{ width: 250, height: 250 }, ...SQUARES]) {
      const geo = geoLayout(state(120), view);
      const label = geo.labels.find((x) => x.name === 'epicycle');
      const box = labelBox('epicycle');
      const at = placeFixed(label, box);
      const reach = geo.epicycle[0].x - geo.centre.x;
      // The middle of the label lies inside the circle.
      const middle = [at.x + box.width / 2, at.y + box.height / 2];
      expect(Math.hypot(middle[0] - geo.centre.x, middle[1] - geo.centre.y)).toBeLessThan(reach);
      expect(
        placeFixed(
          geo.labels.find((x) => x.name === 'deferent'),
          box,
        ).y + box.height,
      ).toBeLessThan(Math.min(...geo.deferent.map((q) => q.y)));
    }
  });
});

// A16: smaller hollow marks where the marked instants crowd together.
describe('marks of the view with the Earth in the middle', () => {
  it('are smaller than those of the view with the Sun, and hollow', () => {
    const s = state(300);
    for (const view of SQUARES) {
      expect(geoLayout(s, view).markerRadius).toBeLessThanOrEqual(3);
      expect(helioLayout(s, view).markerRadius).toBe(5);
    }
    const log = draw(drawGeoScene, s, SQUARES[1]);
    const rings = log.filter(([name, , , radius]) => name === 'arc' && radius === 3);
    expect(rings).toHaveLength(1);
    const ring = log.indexOf(rings[0]);
    expect(log[ring + 1][0]).toBe('stroke');
  });
});

describe('drawing', () => {
  const painters = [
    ['helio', drawHelioScene, SQUARES[1]],
    ['geo', drawGeoScene, SQUARES[1]],
    ['sky', (ctx, s, size, stars) => drawSkyScene(ctx, s, size, stars, 'geo'), SKIES[1]],
  ];
  const dashes = (log) => log.filter(([n, v]) => n === 'setLineDash' && v.length > 0);

  it.each(painters)('%s: same state, same calls, and never any text', (_name, paint, size) => {
    const s = state(170, { trace: true });
    const log = draw(paint, s, size);
    expect(log.length).toBeGreaterThan(100);
    expect(draw(paint, s, size)).toEqual(log);
    expect(log.filter(([name]) => /Text|font/.test(name))).toEqual([]);
  });

  it.each(painters)('%s: dashed and thick only once the motion turns back', (_n, paint, size) => {
    expect(dashes(draw(paint, state(100, { trace: true }), size))).toEqual([]);
    const log = draw(paint, state(170, { trace: true }), size);
    expect(dashes(log)).toHaveLength(1);
    expect(log.some(([n, v]) => n === 'set lineWidth' && v >= 4)).toBe(true);
  });
});
