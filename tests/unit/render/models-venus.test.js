import { describe, it, expect } from 'vitest';
import {
  VENUS_GEO_HALF_EXTENT,
  VENUS_HELIO_HALF_EXTENT,
  drawVenusGeoScene,
  drawVenusHelioScene,
  venusGeoLayout,
  venusHelioLayout,
} from '../../../site/lib/render/models-venus-scene.js';
import {
  discOutline,
  drawStrip,
  drawTelescope,
  stripLayout,
  telescopeLayout,
} from '../../../site/lib/render/venus-telescope.js';
import { createProjection } from '../../../site/lib/render/models-orbit-scene.js';
import { VENUS_WINDOW, computeVenusState } from '../../../site/lib/core/models-venus-state.js';
import { placeFixed } from '../../../site/lib/render/fixed-label.js';
import { generateStars } from '../../../site/lib/render/starfield.js';
import { DAY } from '../_helpers/orbit.js';
import { recorder } from '../_helpers/recorder.js';

const A_EARTH = 149.598e9;
const MODELS = ['helio', 'geo'];
/** From the narrowest column of the wide window, 262 px, to the widest. */
const SQUARES = [262, 358, 420].map((size) => ({ width: size, height: size }));
const SCOPES = [
  { width: 250, height: 180 },
  { width: 400, height: 200 },
  { width: 358, height: 220 },
];
const STRIPS = [
  { width: 250, height: 40 },
  { width: 400, height: 40 },
];
const TIMES = Array.from({ length: 147 }, (_, i) => Math.min(i * 4 * DAY, VENUS_WINDOW));
const state = (days) => computeVenusState({ offset: days * DAY });
const labelBox = (name) => ({
  width: ['sun', 'earth', 'venus'].includes(name) ? 46 : 70,
  height: 18,
});
const inside = (q, size) => q.x >= 0 && q.y >= 0 && q.x <= size.width && q.y <= size.height;
const heading = ({ from, to }) => Math.atan2(from.y - to.y, to.x - from.x);
/** The area inside a closed outline. */
const area = (points) =>
  Math.abs(
    points.reduce((sum, p, i) => {
      const q = points[(i + 1) % points.length];
      return sum + p.x * q.y - q.x * p.y;
    }, 0),
  ) / 2;
const draw = (paint, ...args) => {
  const { ctx, log } = recorder();
  paint(ctx, ...args);
  return log;
};

describe('Venus model views', () => {
  it('have scales of their own that hold every circle', () => {
    expect(VENUS_HELIO_HALF_EXTENT).toBeCloseTo(1.25 * A_EARTH, -3);
    expect(VENUS_GEO_HALF_EXTENT).toBeCloseTo(1.25 * A_EARTH, -3);
  });

  it('draw circles and positions to scale, inside the view, with parallel lines of sight', () => {
    for (const size of SQUARES) {
      for (const time of TIMES) {
        const s = computeVenusState({ offset: time });
        const helio = venusHelioLayout(s, size);
        const geo = venusGeoLayout(s, size);
        const p = createProjection(VENUS_GEO_HALF_EXTENT, size);
        expect(helio.earth).toMatchObject(p.toScreen(s.helio.earth));
        expect(helio.planet).toMatchObject(p.toScreen(s.helio.planet));
        expect(geo.sun).toMatchObject(p.toScreen(s.geo.sun));
        expect(geo.centre).toMatchObject(p.toScreen(s.geo.centre));
        expect(geo.planet).toMatchObject(p.toScreen(s.geo.planet));
        const between = Math.hypot(geo.planet.x - helio.planet.x, geo.planet.y - helio.planet.y);
        expect(between).toBeGreaterThan(1);
        expect(Math.cos(heading(geo.sight) - heading(helio.sight))).toBeCloseTo(1, 9);
      }
      const s = state(100);
      const circles = [
        ...venusHelioLayout(s, size).orbits.earth,
        ...venusHelioLayout(s, size).orbits.planet,
        ...venusGeoLayout(s, size).sunCircle,
        ...venusGeoLayout(s, size).deferent,
        ...venusGeoLayout(s, size).epicycle,
      ];
      expect(circles.length).toBeGreaterThan(900);
      for (const q of circles) expect(inside(q, size)).toBe(true);
    }
  });

  it("draw the line from the Earth to the Sun through the epicycle's centre", () => {
    const geo = venusGeoLayout(state(100), SQUARES[1]);
    expect(geo.sunLine.from).toEqual({ x: geo.earth.x, y: geo.earth.y });
    expect(geo.sunLine.to).toEqual({ x: geo.sun.x, y: geo.sun.y });
    const along = heading(geo.sunLine) - heading({ from: geo.earth, to: geo.centre });
    expect(Math.cos(along)).toBeCloseTo(1, 12);
  });

  it.each([
    ['helio', venusHelioLayout, ['sun below', 'earth below', 'venus above']],
    [
      'geo',
      venusGeoLayout,
      ['earth below', 'sun above', 'venus below', 'epicycle left', 'deferent above'],
    ],
  ])('keep each label at one offset and inside the view: %s', (_name, layout, sides) => {
    for (const size of SQUARES) {
      const offsets = new Map();
      for (const time of TIMES) {
        const labels = layout(computeVenusState({ offset: time }), size).labels ?? [];
        expect(labels.map((l) => `${l.name} ${l.side}`)).toEqual(sides);
        for (const label of labels) {
          const box = labelBox(label.name);
          const at = placeFixed(label, box);
          const offset = `${(at.x - label.x).toFixed(6)} ${(at.y - label.y).toFixed(6)}`;
          offsets.set(label.name, (offsets.get(label.name) ?? new Set()).add(offset));
          expect(inside(at, size), `${label.name}`).toBe(true);
          expect(inside({ x: at.x + box.width, y: at.y + box.height }, size), label.name).toBe(
            true,
          );
        }
      }
      for (const [name, seen] of offsets) expect(seen.size, name).toBe(1);
    }
  });

  // A21: "epicykel" ends at the rightmost point of its circle, "deferent" stands on the top of
  // its own.
  it("anchor the labels of the two circles at the circles' own points", () => {
    for (const size of SQUARES) {
      const layout = venusGeoLayout(state(100), size);
      const named = Object.fromEntries(layout.labels.map((l) => [l.name, l]));
      const right = Math.max(...layout.epicycle.map((q) => q.x));
      const top = Math.min(...layout.deferent.map((q) => q.y));
      expect(named.epicycle.x).toBeCloseTo(right, 1);
      expect(named.epicycle.y).toBeCloseTo(layout.centre.y, 6);
      expect(named.deferent.y).toBeCloseTo(top, 1);
      expect(named.deferent.x).toBeCloseTo(layout.earth.x, 6);
      expect([named.epicycle.radius, named.deferent.radius]).toEqual([0, 0]);
    }
  });

  it('are drawn the same from the same state, without text', () => {
    for (const paint of [drawVenusHelioScene, drawVenusGeoScene]) {
      const size = SQUARES[1];
      const stars = generateStars({ seed: 1, ...size, count: 20 });
      const log = draw(paint, state(100), size, stars);
      expect(log.length).toBeGreaterThan(100);
      expect(draw(paint, state(100), size, stars)).toEqual(log);
      expect(log.filter(([name]) => /Text|font/.test(name))).toEqual([]);
    }
  });
});

describe('telescope view (SIM-009.14)', () => {
  it('outlines a disc whose lit area is the lit fraction, on the side of the Sun', () => {
    for (const lit of [0.02, 0.25, 0.5, 0.75, 0.98]) {
      for (const side of [1, -1]) {
        const outline = discOutline({ x: 0, y: 0 }, 100, lit, side);
        expect(area(outline) / (Math.PI * 100 ** 2)).toBeCloseTo(lit, 2);
        const mean = outline.reduce((sum, p) => sum + p.x, 0) / outline.length;
        if (lit < 0.5) expect(Math.sign(mean)).toBe(side);
        for (const p of outline) expect(Math.hypot(p.x, p.y)).toBeLessThanOrEqual(100 + 1e-9);
      }
    }
  });

  it('sizes the disc by the apparent size, on one scale for both models', () => {
    for (const size of SCOPES) {
      const largest = telescopeLayout(
        computeVenusState({ offset: VENUS_WINDOW / 2 }),
        size,
        'helio',
      );
      for (const days of [0, 100, 250]) {
        const s = state(days);
        const [helio, geo] = MODELS.map((model) => telescopeLayout(s, size, model));
        expect(helio.radius / largest.radius).toBeCloseTo(s.models.helio.size, 9);
        expect(geo.radius).toBeCloseTo(helio.radius, 9);
        expect(geo.lit).toBe(s.models.geo.lit);
        expect(helio.lit).toBe(s.models.helio.lit);
      }
      expect(2 * largest.radius).toBeLessThanOrEqual(Math.min(size.width, size.height));
      expect(2 * largest.radius).toBeGreaterThan(0.75 * Math.min(size.width, size.height));
    }
  });

  // North up, east left: east of the Sun, the Sun is to the west, on the right.
  it('lights the side toward the Sun: the right while Venus stands east of it', () => {
    expect(telescopeLayout(state(100), SCOPES[0], 'helio').side).toBe(1);
    expect(telescopeLayout(state(500), SCOPES[0], 'helio').side).toBe(-1);
    expect(telescopeLayout(state(500), SCOPES[0], 'geo').side).toBe(-1);
  });

  it('keeps a faint outline of the whole disc, lit or not, and differs between the models', () => {
    const s = computeVenusState({ offset: 0 });
    const [helio, geo] = MODELS.map((model) => draw(drawTelescope, s, SCOPES[0], model));
    expect(geo.filter(([name]) => name === 'stroke').length).toBeGreaterThan(0);
    expect(helio).not.toEqual(geo);
    expect(draw(drawTelescope, s, SCOPES[0], 'geo')).toEqual(geo);
    expect([...helio, ...geo].filter(([name]) => /Text|font/.test(name))).toEqual([]);
  });
});

describe('strip of phases (SIM-009.16)', () => {
  it('has nine discs of one size, inside it, each with the phase of its model', () => {
    for (const size of STRIPS) {
      for (const model of MODELS) {
        const s = state(100);
        const { discs } = stripLayout(s, size, model);
        expect(discs).toHaveLength(9);
        expect(new Set(discs.map((d) => d.radius)).size).toBe(1);
        expect(discs.map((d) => d.lit)).toEqual(s.strip[model].map((d) => d.lit));
        expect(discs.map((d) => d.side)).toEqual(s.strip[model].map((d) => (d.east ? 1 : -1)));
        for (const [i, d] of discs.entries()) {
          expect(d.x).toBeCloseTo(((i + 0.5) / 9) * size.width, 9);
          expect(d.x - d.radius).toBeGreaterThanOrEqual(0);
          expect(d.y + d.radius).toBeLessThanOrEqual(size.height);
          expect(d.current).toBe(i === s.nearest);
        }
      }
    }
  });

  it('is drawn the same from the same state, and marks the present disc', () => {
    const a = draw(drawStrip, state(0), STRIPS[0], 'helio');
    expect(draw(drawStrip, state(0), STRIPS[0], 'helio')).toEqual(a);
    expect(draw(drawStrip, state(292), STRIPS[0], 'helio')).not.toEqual(a);
  });
});
