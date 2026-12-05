// SIM-008: the side view and the observer's view as functions of state and size.
import { describe, it, expect } from 'vitest';
import {
  DRAWN_SLOPE,
  IMAGE_COLOURS,
  SIDE_LABELS,
  SKY_LABELS,
  drawSide,
  drawSky,
  exaggeration,
  sideLayout,
  skyLayout,
  sideLabels,
  skyLabels,
} from '../../../site/lib/render/lens-scene.js';
import {
  PRESETS,
  PRESET_IDS,
  SOURCE_RADIUS,
  STEP_OFFSETS,
  computeState,
  timeOfOffset,
} from '../../../site/lib/core/lens-state.js';
import { generateStars } from '../../../site/lib/render/starfield.js';
import { recorder } from '../_helpers/recorder.js';

const ARCSEC = Math.PI / 648000;
const SIDE = [
  { width: 430, height: 600 },
  { width: 300, height: 480 },
  { width: 736, height: 480 },
  { width: 358, height: 320 },
  { width: 326, height: 300 },
];
const SKY = [
  { width: 430, height: 600 },
  { width: 300, height: 480 },
  { width: 736, height: 600 },
  { width: 358, height: 358 },
  { width: 326, height: 326 },
];
const OFFSETS = [-2, -1.2, -0.4, -0.15, 0, 0.1, 0.4, 1, 2];
const MASSES = [0.25, 1, 4];
const STATES = PRESET_IDS.flatMap((preset) =>
  MASSES.flatMap((massFactor) =>
    OFFSETS.map((offset) => computeState({ preset, massFactor, time: timeOfOffset(offset) })),
  ),
);
const at = (offset, massFactor = 1) => computeState({ massFactor, time: timeOfOffset(offset) });
const inside = (p, size, slack = 0.5) =>
  p.x >= -slack && p.y >= -slack && p.x <= size.width + slack && p.y <= size.height + slack;
const slope = (a, b) => (b.y - a.y) / (b.x - a.x);
/** Upwards on the screen is a smaller y. */
const rise = (a, b) => -slope(a, b);

describe('SIM-008.1, .5 and .12 the side view', () => {
  it('has exactly two paths, from the source past the lens to the observer, one on each side', () => {
    for (const state of STATES) {
      for (const size of SIDE) {
        const { paths, source, observer, lens } = sideLayout(state, size);
        expect(paths.map((p) => p.id)).toEqual(['upper', 'lower']);
        for (const { points } of paths) {
          expect(points[0].x).toBeCloseTo(source.x, 6);
          expect(points[0].y).toBeCloseTo(source.y, 6);
          expect(points.at(-1).x).toBeCloseTo(observer.x, 6);
          expect(points.at(-1).y).toBeCloseTo(observer.y, 6);
        }
        const atLens = paths.map(({ points }) =>
          points.reduce((a, b) => (Math.abs(b.x - lens.x) < Math.abs(a.x - lens.x) ? b : a)),
        );
        expect(atLens[0].y).toBeLessThan(lens.y);
        expect(atLens[1].y).toBeGreaterThan(lens.y);
        expect(source.x).toBeLessThan(lens.x);
        expect(lens.x).toBeLessThan(observer.x);
        expect(observer.y).toBeCloseTo(lens.y, 9);
      }
    }
  });

  // The directions far from the lens are those of the lens equation: at the observer the angle of
  // the image, and the whole bend 2 (theta - beta), which is 2 thetaE^2 / theta.
  it('has at the observer the direction of the image, and the bend of the lens equation', () => {
    for (const state of STATES) {
      const { paths } = sideLayout(state, SIDE[0]);
      for (const { id, points } of paths) {
        const theta = state.images[id] / state.thetaE0;
        // Seen from the observer the image is `theta` above the axis: the light comes down from
        // there, so left to right the path falls.
        expect(rise(points.at(-2), points.at(-1))).toBeCloseTo(-DRAWN_SLOPE * theta, 9);
        const leaving = rise(points[0], points[1]);
        const bend = leaving - rise(points.at(-2), points.at(-1));
        expect(bend * theta).toBeCloseTo(2 * DRAWN_SLOPE * state.thetaRatio ** 2, 8);
      }
    }
  });

  it('is a smooth curve, straight far from the lens and bent most where it passes it', () => {
    for (const state of [at(-1), at(0), at(1.5, 4)]) {
      const { paths, lens, bend } = sideLayout(state, SIDE[0]);
      for (const { points } of paths) {
        const turns = points.slice(1, -1).map((p, i) => ({
          x: p.x,
          turn:
            Math.abs(Math.atan(slope(p, points[i + 2])) - Math.atan(slope(points[i], p))) /
            ((points[i + 2].x - points[i].x) / 2),
        }));
        for (const { x, turn } of turns) {
          if (Math.abs(x - lens.x) > bend + 3) expect(turn).toBeLessThan(1e-9);
        }
        const most = turns.reduce((a, b) => (b.turn > a.turn ? b : a));
        expect(Math.abs(most.x - lens.x)).toBeLessThan(0.3 * bend);
        // No corner: no step turns by more than a few degrees.
        for (const [i, p] of points.slice(1, -1).entries()) {
          const corner = Math.atan(slope(p, points[i + 2])) - Math.atan(slope(points[i], p));
          expect(Math.abs(corner)).toBeLessThan(0.08);
        }
      }
    }
  });

  // Light does not go through the mass: the mark of the lens stays clear of both paths, also
  // where a light lens is passed very closely.
  it('keeps both paths clear of the mark of the lens', () => {
    for (const massFactor of [0.25, 1, 4]) {
      for (let i = -20; i <= 20; i++) {
        for (const size of SIDE) {
          const { paths, lens } = sideLayout(at(i / 10, massFactor), size);
          const nearest = Math.min(
            ...paths.flatMap((p) => p.points.map((q) => Math.hypot(q.x - lens.x, q.y - lens.y))),
          );
          // Half the width of a path is 1 px.
          expect(nearest, `${massFactor} ${i / 10} ${size.width}`).toBeGreaterThan(lens.radius + 1);
          expect(lens.radius).toBeGreaterThanOrEqual(1);
        }
      }
    }
  });

  it('draws the source at the offset of the state, with its size, in the same flat scale', () => {
    for (const state of [at(-2), at(0.5, 4)]) {
      const { source, observer, length } = sideLayout(state, SIDE[1]);
      expect((observer.y - source.y) / length).toBeCloseTo(DRAWN_SLOPE * state.offset, 12);
      expect(source.radius / length).toBeCloseTo(DRAWN_SLOPE * SOURCE_RADIUS, 12);
    }
  });

  // SIM-008.9: the page states how much the angles are exaggerated.
  it('says how much it exaggerates the angles', () => {
    for (const preset of PRESET_IDS) {
      expect(exaggeration(preset) * PRESETS[preset].einstein).toBeCloseTo(DRAWN_SLOPE, 12);
    }
    expect(exaggeration('star')).toBeGreaterThan(5e7);
  });

  it('holds every path, body and label inside the stage', () => {
    for (const state of STATES) {
      for (const size of SIDE) {
        const layout = sideLayout(state, size);
        const points = [...layout.paths.flatMap((p) => p.points), layout.observer, layout.source];
        expect(points.every((p) => inside(p, size))).toBe(true);
        for (const box of Object.values(sideLabels(layout, extents(SIDE_LABELS)))) {
          expect(
            inside(box, size) && inside({ x: box.x + box.width, y: box.y + box.height }, size),
          ).toBe(true);
        }
      }
    }
  });
});

const WIDTHS = { source: 130, lens: 62, observer: 90, ring: 22, upper: 88, lower: 88, scale: 60 };
const extents = (names) =>
  Object.fromEntries(names.map((name) => [name, { width: WIDTHS[name], height: 16 }]));

describe("SIM-008.1, .4 and .6 the observer's view", () => {
  it('has the lens in the middle and the outlines of the model around it', () => {
    for (const state of STATES) {
      for (const size of SKY) {
        const layout = skyLayout(state, size);
        expect(layout.lens).toMatchObject({ x: size.width / 2, y: size.height / 2 });
        expect(layout.ring).toBe(state.outlines.ring);
        for (const id of ['upper', 'lower']) {
          const drawn = layout.outlines[id];
          const model = state.outlines[id];
          expect(drawn).toHaveLength(model.length);
          expect(drawn[7].x - layout.lens.x).toBeCloseTo(model[7].x * layout.unit, 9);
          expect(layout.lens.y - drawn[7].y).toBeCloseTo(model[7].y * layout.unit, 9);
          expect(drawn.every((p) => inside(p, size))).toBe(true);
        }
        expect(layout.einstein).toBeCloseTo(state.thetaRatio * layout.unit, 9);
      }
    }
  });

  it('shows the source where it would be without the lens, only when asked', () => {
    const shown = skyLayout(at(1.5), SKY[0]);
    expect((shown.lens.y - shown.source.y) / shown.unit).toBeCloseTo(1.5, 9);
    expect(shown.source.radius / shown.unit).toBeCloseTo(SOURCE_RADIUS, 12);
    const hidden = skyLayout(computeState({ undeflected: false }), SKY[0]);
    expect(hidden.source).toBeNull();
    expect(hidden.anchors.source).toBeUndefined();
  });

  it('has a scale bar of a round angle that is what it says', () => {
    for (const preset of PRESET_IDS) {
      for (const size of SKY) {
        const state = computeState({ preset });
        const { scale, unit } = skyLayout(state, size);
        const perUnit = state.thetaE0 / ARCSEC;
        expect(scale.length / unit).toBeCloseTo(scale.arcsec / perUnit, 9);
        const lead = scale.arcsec / 10 ** Math.floor(Math.log10(scale.arcsec) + 1e-9);
        expect([1, 2, 5]).toContain(Math.round(lead));
        expect(scale.length).toBeGreaterThanOrEqual(36);
        expect(scale.length).toBeLessThan(size.width / 2);
      }
    }
  });

  it('keeps one scale while the source moves and the mass changes', () => {
    expect(new Set(STATES.map((state) => skyLayout(state, SKY[3]).unit.toFixed(9))).size).toBe(1);
  });
});

describe('PL-4.7 the labels', () => {
  /** Whether two boxes share no point. */
  const apart = (p, q) =>
    p.x + p.width <= q.x || q.x + q.width <= p.x || p.y + p.height <= q.y || q.y + q.height <= p.y;
  const skyBoxes = (state, size) => skyLabels(skyLayout(state, size), extents(SKY_LABELS));

  // PL-4.7 lets names cross for a moment; the states a learner rests in read clearly: the ready
  // state, the ring, the source far to either side and every step of reduced motion, with the
  // preset the page starts with.
  it('do not lie on one another in the view of the observer where the learner rests', () => {
    const rests = [computeState(), ...STEP_OFFSETS.map((offset) => at(offset))];
    const found = [];
    for (const state of rests) {
      for (const size of SKY) {
        const boxes = Object.entries(skyBoxes(state, size));
        for (const [j, [a, p]] of boxes.entries()) {
          for (const [b, q] of boxes.slice(j + 1)) {
            if (!apart(p, q)) found.push(`${a} on ${b} at ${state.offset}, ${size.width}`);
          }
        }
      }
    }
    expect(found).toEqual([]);
  });

  // With a light lens the near image stays close to the source far out: its name makes room.
  it('keep the name of the source off those of the images with the lightest lens, far out', () => {
    for (const offset of [-2, 2]) {
      for (const size of SKY) {
        const { source, upper, lower } = skyBoxes(at(offset, 0.25), size);
        expect(apart(source, upper), `upper ${offset} ${size.width}`).toBe(true);
        expect(apart(source, lower), `lower ${offset} ${size.width}`).toBe(true);
      }
    }
  });

  // The two longest-lived neighbours: the lens and the source that passes right behind it.
  it('keep the names of the source and the lens well apart, at any place or mass', () => {
    const found = [];
    for (const massFactor of [0.25, 1, 4]) {
      for (let i = -40; i <= 40; i++) {
        const state = at(i / 20, massFactor);
        for (const size of SKY) {
          const { source, lens } = skyBoxes(state, size);
          // Side by side they must not read as one phrase: several spaces lie between them.
          if (source.x - (lens.x + lens.width) < 10) {
            found.push(`${i / 20} ${massFactor} ${size.width}`);
          }
        }
      }
    }
    expect(found).toEqual([]);
  });

  for (const [view, names, layoutOf, place, sizes] of [
    ['side', SIDE_LABELS, sideLayout, sideLabels, SIDE],
    ['sky', SKY_LABELS, skyLayout, skyLabels, SKY],
  ]) {
    it(`keep one offset from what they name and stay in the ${view} view`, () => {
      const offsets = new Map();
      for (const state of STATES) {
        for (const size of sizes) {
          const layout = layoutOf(state, size);
          expect(Object.keys(layout.anchors).sort()).toEqual([...names].sort());
          for (const [name, box] of Object.entries(place(layout, extents(names)))) {
            const offset = `${(box.x - layout.anchors[name].x).toFixed(6)},${(box.y - layout.anchors[name].y).toFixed(6)}`;
            // A source disc grows with the view, so its label's offset does with it.
            const key = name === 'source' ? `${name} ${size.width}x${size.height}` : name;
            offsets.set(key, (offsets.get(key) ?? new Set()).add(offset));
            const corner = { x: box.x + box.width, y: box.y + box.height };
            expect(
              inside(box, size) && inside(corner, size),
              `${name} ${state.offset} ${size.width}`,
            ).toBe(true);
          }
        }
      }
      for (const [name, found] of offsets) expect([...found], name).toHaveLength(1);
    });
  }
});

describe('SIM-008 drawing', () => {
  const stars = generateStars({ seed: 1, count: 20, width: 400, height: 400 });
  const draw = (paint, state, size) => {
    const { ctx, log } = recorder();
    paint(ctx, state, size, stars);
    return log;
  };

  it('is a pure function of state and size, and writes no text', () => {
    for (const state of [at(-2), at(0), at(0.4, 4)]) {
      for (const paint of [drawSide, drawSky]) {
        const log = draw(paint, state, SKY[0]);
        expect(draw(paint, state, SKY[0])).toEqual(log);
        expect(log.filter(([name]) => /Text/.test(name))).toEqual([]);
        expect(log.length).toBeGreaterThan(80);
      }
    }
  });

  // The colours are those of the two paths of the side view: above the lens one, below the other.
  it('strokes what lies above the lens in one colour and what lies below in the other', () => {
    for (const state of [at(-1), at(0), at(0.1), at(1)]) {
      const middle = SKY[0].height / 2;
      const strokes = { [IMAGE_COLOURS.upper]: [], [IMAGE_COLOURS.lower]: [] };
      let colour = '';
      let path = [];
      for (const [name, ...args] of draw(drawSky, state, SKY[0])) {
        if (name === 'beginPath') path = [];
        if (name === 'moveTo' || name === 'lineTo') path.push(args[1]);
        if (name === 'set strokeStyle') colour = args[0];
        if (name === 'stroke') strokes[colour]?.push(...path);
      }
      expect(strokes[IMAGE_COLOURS.upper].length, `${state.offset}`).toBeGreaterThan(100);
      expect(strokes[IMAGE_COLOURS.lower].length, `${state.offset}`).toBeGreaterThan(100);
      expect(Math.max(...strokes[IMAGE_COLOURS.upper])).toBeLessThanOrEqual(middle + 3);
      expect(Math.min(...strokes[IMAGE_COLOURS.lower])).toBeGreaterThanOrEqual(middle - 3);
    }
  });

  // A faint image close to a light lens is not hidden under the mark of the lens.
  it('draws the images over the mark of the lens', () => {
    const log = draw(drawSky, at(-2, 0.25), SKY[0]);
    const mark = log.findIndex(([name, , , radius]) => name === 'arc' && radius === 4);
    const image = log.findIndex(([name]) => name === 'closePath');
    expect(mark).toBeGreaterThan(-1);
    expect(image).toBeGreaterThan(mark);
  });

  it('fills a ring between its two edges, and two images each by themselves', () => {
    const evenOdd = (state) =>
      draw(drawSky, state, SKY[0]).filter(([name, rule]) => name === 'fill' && rule === 'evenodd');
    expect(evenOdd(at(0))).toHaveLength(1);
    expect(evenOdd(at(1))).toHaveLength(0);
  });

  it('draws less when the source without the lens is not asked for', () => {
    expect(draw(drawSky, computeState({ undeflected: false }), SKY[0]).length).toBeLessThan(
      draw(drawSky, computeState({}), SKY[0]).length,
    );
  });
});
