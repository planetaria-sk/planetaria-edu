import { describe, it, expect } from 'vitest';
import {
  TELESCOPE_LABELS,
  TOP_LABELS,
  drawTelescope,
  drawTop,
  telescopeAnchors,
  telescopeLayout,
  topLayout,
} from '../../../site/lib/render/parallax-scene.js';
import { DISTANCE_RANGE, computeState } from '../../../site/lib/core/parallax-state.js';
import { generateStars } from '../../../site/lib/render/starfield.js';
import { placeFixed } from '../../../site/lib/render/labels.js';
import { recorder } from '../_helpers/recorder.js';

const ARCSEC = Math.PI / 648000;
/** Views of the wide windows, of the narrow one and of a phone. */
const SIZES = [
  { width: 440, height: 520 },
  { width: 290, height: 430 },
  { width: 358, height: 394 },
  { width: 358, height: 358 },
];
const inside = (p, size) => p.x >= 0 && p.y >= 0 && p.x <= size.width && p.y <= size.height;

describe('the view from above (SIM-013.1)', () => {
  const size = SIZES[0];

  it('draws the Sun, the orbit, the Earth, the star and a band of distant stars', () => {
    const layout = topLayout(computeState({ time: 0 }), size);
    expect(layout.sun.x).toBe(size.width / 2);
    // At the start of the year the Earth stands between the Sun and the star.
    expect(layout.earth.x).toBeCloseTo(layout.sun.x, 9);
    expect(layout.earth.y).toBeCloseTo(layout.sun.y - layout.orbit, 9);
    expect(layout.star.y).toBeLessThan(layout.earth.y);
    expect(layout.bandBottom).toBeLessThan(layout.star.y);
    expect(layout.second).toBeNull();
    expect(layout.marks).toBeNull();
  });

  it('takes the Earth round: a quarter of the year to the left, half the year below', () => {
    const quarter = topLayout(computeState({ time: 3 }), size);
    expect(quarter.earth.x).toBeCloseTo(quarter.sun.x - quarter.orbit, 9);
    const half = topLayout(computeState({ time: 6 }), size);
    expect(half.earth.y).toBeCloseTo(half.sun.y + half.orbit, 9);
  });

  it('draws the line of sight from the Earth through the star to the band', () => {
    for (const time of [1, 3, 8.5]) {
      const { earth, star, sight, bandBottom } = topLayout(computeState({ time }), size);
      const cross =
        (star.x - earth.x) * (sight.y - earth.y) - (star.y - earth.y) * (sight.x - earth.x);
      expect(cross).toBeCloseTo(0, 6);
      expect(sight.y).toBeLessThan(bandBottom);
    }
  });

  it('draws a farther star farther up, on a compressed scale (SIM-013.5, .8)', () => {
    const y = (parsecs) => topLayout(computeState({ parsecs }), size).star.y;
    const at = [DISTANCE_RANGE.min, 10, 100, 1000, DISTANCE_RANGE.max].map(y);
    expect([...at].sort((a, b) => b - a)).toEqual(at);
    // Equal ratios of distance, equal steps on the picture.
    expect(y(10) - y(100)).toBeCloseTo(y(100) - y(1000), 9);
  });

  it('marks the two positions six months apart, with the angle between the lines (SIM-013.9)', () => {
    const layout = topLayout(computeState({ marks: true, time: 1 }), size);
    const [a, b] = layout.marks.positions;
    expect(a.earth.x).toBeCloseTo(layout.sun.x - layout.orbit, 9);
    expect(b.earth.x).toBeCloseTo(layout.sun.x + layout.orbit, 9);
    expect(a.sight.x - layout.sun.x).toBeCloseTo(layout.sun.x - b.sight.x, 9);
    expect(layout.marks.half).toBeCloseTo(
      Math.atan(layout.orbit / (layout.sun.y - layout.star.y)),
      12,
    );
    expect(layout.anchors.angle).toBeDefined();
  });

  it('draws a second star on the same line from the Sun (SIM-013.6)', () => {
    const layout = topLayout(computeState({ second: { parsecs: 100 } }), size);
    expect(layout.second.star.x).toBe(layout.star.x);
    expect(layout.second.star.y).toBeLessThan(layout.star.y);
    expect(layout.anchors.second).toBeDefined();
  });

  it('keeps everything inside the view at every size, time and distance', () => {
    for (const view of SIZES) {
      for (const parsecs of [DISTANCE_RANGE.min, DISTANCE_RANGE.max]) {
        for (let time = 0; time <= 12; time += 0.5) {
          const state = computeState({ parsecs, time, marks: true, second: { parsecs } });
          const layout = topLayout(state, view);
          const points = [
            layout.earth,
            layout.star,
            layout.sight,
            layout.second.sight,
            ...layout.marks.positions.flatMap((m) => [m.earth, m.sight]),
            { x: layout.sun.x + layout.orbit, y: layout.sun.y + layout.orbit },
            { x: layout.sun.x - layout.orbit, y: layout.sun.y - layout.orbit },
          ];
          for (const p of points) expect(inside(p, view), `${view.width} ${time}`).toBe(true);
        }
      }
    }
  });
});

describe('the telescope view (SIM-013.1, .4, .7)', () => {
  const size = SIZES[0];

  it('places the star by its offset, east to the left and north up', () => {
    const state = computeState({ preset: 'vega', time: 2 });
    const layout = telescopeLayout(state, size);
    const [{ centre, star }] = layout.stars;
    expect(centre).toEqual({ x: size.width / 2, y: size.height / 2 });
    expect(star.x).toBeCloseTo(centre.x - state.offset.x * layout.scale, 9);
    expect(star.y).toBeCloseTo(centre.y - state.offset.y * layout.scale, 9);
  });

  it('has a scale bar that is right for the shift, at every magnification', () => {
    for (const [parsecs, arcsec] of [
      [1.5, 1],
      [20, 0.1],
      [500, 0.01],
      [9000, 0.001],
    ]) {
      const state = computeState({ parsecs, latitude: 0 });
      const layout = telescopeLayout(state, size);
      expect(layout.bar.arcsec).toBeCloseTo(arcsec, 12);
      expect(layout.bar.length / layout.scale / ARCSEC).toBeCloseTo(arcsec, 12);
      // A quarter of the year: the star stands one parallax from the centre.
      const [{ centre, star }] = layout.stars;
      expect((star.x - centre.x) / layout.bar.length).toBeCloseTo(1 / parsecs / arcsec, 5);
    }
  });

  it('draws the uncertainty to the same scale, and says when it is below a pixel', () => {
    const near = telescopeLayout(computeState(), size);
    expect(near.sigma / near.scale / ARCSEC).toBeCloseTo(0.00114, 12);
    expect(near.sigmaHidden).toBe(true);
    const far = telescopeLayout(computeState({ preset: 'rsPup' }), size);
    expect(far.sigma / far.scale / ARCSEC).toBeCloseTo(0.00114, 12);
    expect(far.sigmaHidden).toBe(false);
  });

  it('stacks two stars with one scale (SIM-013.6)', () => {
    const state = computeState({ parsecs: 2, latitude: 0, second: { parsecs: 4 } });
    const { stars } = telescopeLayout(state, size);
    expect(stars).toHaveLength(2);
    expect(stars[1].centre.y).toBeGreaterThan(stars[0].centre.y);
    const out = stars.map(({ star, centre }) => star.x - centre.x);
    expect(out[0] / out[1]).toBeCloseTo(2, 5);
  });

  it('marks the two positions six months apart', () => {
    const layout = telescopeLayout(computeState({ marks: true, time: 1, latitude: 0 }), size);
    const [a, b] = layout.stars[0].marks;
    const state = computeState();
    expect((a.x - b.x) / layout.scale).toBeCloseTo(state.shift, 9);
    expect(a.y).toBeCloseTo(b.y, 9);
  });

  it('keeps every path and every name inside the view', () => {
    const name = { width: 100, height: 17 };
    for (const view of SIZES) {
      for (const second of [null, { parsecs: DISTANCE_RANGE.min }]) {
        for (const latitude of [-Math.PI / 2, -0.8, 0, 0.8, Math.PI / 2]) {
          for (let time = 0; time <= 12; time += 0.25) {
            const state = computeState({ parsecs: DISTANCE_RANGE.min, latitude, time, second });
            const layout = telescopeLayout(state, view);
            const here = `${view.width}x${view.height} ${latitude} ${time}`;
            for (const star of layout.stars) {
              for (const p of star.path) expect(inside(p, view), here).toBe(true);
            }
            const boxes = Object.values(telescopeAnchors(layout)).map((anchor) => ({
              ...placeFixed(anchor, name),
              ...name,
            }));
            for (const box of boxes) {
              expect(inside(box, view), here).toBe(true);
              expect(inside({ x: box.x + box.width, y: box.y + box.height }, view), here).toBe(
                true,
              );
              // Below the statement of the magnification, and clear of the scale bar.
              expect(box.y, here).toBeGreaterThanOrEqual(24);
              const overBar =
                box.x < layout.bar.x + layout.bar.length && box.y + box.height > layout.bar.y - 20;
              expect(overBar, here).toBe(false);
            }
            if (boxes.length === 2) {
              const [a, b] = boxes;
              const apart = a.y + a.height <= b.y || b.y + b.height <= a.y;
              expect(apart || a.x + a.width <= b.x || b.x + b.width <= a.x, here).toBe(true);
            }
          }
        }
      }
    }
  });
});

/** The polylines a drawing stroked: their points, and whether they were dashed. */
function strokes(log) {
  const out = [];
  let points = [];
  let dashed = false;
  for (const [name, ...args] of log) {
    if (name === 'beginPath') points = [];
    if (name === 'moveTo' || name === 'lineTo') points.push({ x: args[0], y: args[1] });
    if (name === 'setLineDash') dashed = args[0].length > 0;
    if (name === 'stroke') out.push({ points, dashed });
  }
  return out;
}
const arcs = (log) =>
  log.filter(([name]) => name === 'arc').map(([, x, y, radius]) => ({ x, y, radius }));
const drawn = (draw, state, view) => {
  const { ctx, log } = recorder();
  draw(ctx, state, view, []);
  return log;
};
const has = (list, points, dashed) =>
  list.some(
    (s) =>
      s.dashed === dashed &&
      s.points.length === points.length &&
      s.points.every((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y) < 1e-9),
  );

describe('what is drawn', () => {
  const size = SIZES[0];

  it('draws the scale bar as long as it says (SIM-013.7)', () => {
    const state = computeState({ preset: 'delCep' });
    const { bar } = telescopeLayout(state, size);
    const list = strokes(drawn(drawTelescope, state, size));
    expect(has(list, [bar, { x: bar.x + bar.length, y: bar.y }], false)).toBe(true);
  });

  it('draws the path of the year dashed and the part passed solid (SIM-013.4)', () => {
    const state = computeState({ time: 5 });
    const [star] = telescopeLayout(state, size).stars;
    const list = strokes(drawn(drawTelescope, state, size));
    expect(has(list, star.path, true)).toBe(true);
    expect(has(list, star.traced, false)).toBe(true);
  });

  it('draws both lines of sight of the six-month marks, and the line between the places', () => {
    const state = computeState({ marks: true, time: 1 });
    const above = strokes(drawn(drawTop, state, size));
    for (const mark of topLayout(state, size).marks.positions) {
      expect(has(above, [mark.earth, mark.sight], true)).toBe(true);
    }
    const [star] = telescopeLayout(state, size).stars;
    expect(has(strokes(drawn(drawTelescope, state, size)), star.marks, true)).toBe(true);
  });
});

/** Every filled or stroked circle of a drawing, with the paint it got, in the order drawn. */
function paints(log) {
  const out = [];
  const set = { fillStyle: '', strokeStyle: '', globalAlpha: 1, lineWidth: 1 };
  let path = [];
  let arc = null;
  let dash = [];
  for (const [name, ...args] of log) {
    if (name.startsWith('set ')) set[name.slice(4)] = args[0];
    if (name === 'setLineDash') dash = args[0];
    if (name === 'beginPath') [path, arc] = [[], null];
    if (name === 'moveTo' || name === 'lineTo') path.push({ x: args[0], y: args[1] });
    if (name === 'arc') arc = { x: args[0], y: args[1], radius: args[2] };
    if (name === 'fill' || name === 'stroke') {
      const colour = name === 'fill' ? set.fillStyle : set.strokeStyle;
      out.push({
        kind: name,
        arc,
        points: path,
        colour,
        alpha: set.globalAlpha,
        width: set.lineWidth,
        dash: dash.join(),
      });
    }
  }
  return out;
}

const STAR_COLOURS = ['#fff3b0', '#9be5ff'];
const same = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 1e-9;
const samePoints = (a, b) => a.length === b.length && a.every((p, i) => same(p, b[i]));
const INSTRUMENT_IDS = ['ground', 'hipparcos', 'hubble', 'gaia'];
const cases = (more = {}) =>
  INSTRUMENT_IDS.flatMap((instrument) =>
    [1.5, 30, 281, 1760, 9000].map((parsecs) => computeState({ parsecs, instrument, ...more })),
  );

// SIM-013.14: the uncertainty can be seen around the star, or the page says it cannot. The owner:
// it reads as the area in which the star lies.
describe('the uncertainty around a star', () => {
  for (const second of [null, { parsecs: 5000 }]) {
    const label = second ? 'two stars' : 'one star';

    it(`is a disc of the star's colour, half transparent, with a thin outline: ${label}`, () => {
      let discs = 0;
      for (const view of SIZES) {
        for (const state of cases({ second, marks: true, time: 5 })) {
          const layout = telescopeLayout(state, view);
          const all = paints(drawn(drawTelescope, state, view));
          const half = all.filter((one) => one.alpha === 0.5);
          if (layout.sigmaHidden) {
            expect(half).toEqual([]);
            continue;
          }
          expect(half).toHaveLength(layout.stars.length);
          layout.stars.forEach(({ star, path, traced, marks }, index) => {
            discs += 1;
            const disc = half[index];
            expect(disc.kind).toBe('fill');
            expect(disc.colour).toBe(STAR_COLOURS[index]);
            expect(same(disc.arc, star)).toBe(true);
            expect(disc.arc.radius).toBeCloseTo(layout.sigma, 9);
            const outline = all.find(
              (one) => one.kind === 'stroke' && one.arc && same(one.arc, star) && one.alpha === 1,
            );
            expect(outline.arc.radius).toBeCloseTo(layout.sigma, 9);
            expect(outline.width).toBeLessThanOrEqual(1);
            // The star itself: a small point of its full colour on a dark rim, above the disc.
            const mark = all.filter(
              (one) =>
                one.kind === 'fill' &&
                one.alpha === 1 &&
                one.arc &&
                same(one.arc, star) &&
                one.arc.radius < layout.sigma,
            );
            expect(mark.at(-1).colour).toBe(STAR_COLOURS[index]);
            expect(mark.at(-1).arc.radius).toBeLessThanOrEqual(layout.sigma - 1.5);
            expect(mark.at(-2).arc.radius).toBeGreaterThan(mark.at(-1).arc.radius);
            // The path of the year, the part passed and the six-month line lie above the disc,
            // each on a wider dark edge, so that they read on it as on the sky.
            for (const points of [path, traced, marks]) {
              const lines = all.filter(
                (one) => one.kind === 'stroke' && samePoints(one.points, points),
              );
              expect(lines).toHaveLength(2);
              const [edge, top] = lines;
              expect(edge.width).toBeGreaterThanOrEqual(top.width + 2);
              expect(edge.dash).toBe(top.dash);
              expect(edge.colour).not.toBe(top.colour);
              expect(all.indexOf(edge)).toBeGreaterThan(all.indexOf(half.at(-1)));
            }
          });
        }
      }
      expect(discs).toBeGreaterThan(10);
    });
  }

  it('is left out, the star at its usual size, where it would be smaller than the mark', () => {
    let hidden = 0;
    for (const view of SIZES) {
      for (const state of cases()) {
        const layout = telescopeLayout(state, view);
        if (!layout.sigmaHidden) continue;
        hidden += 1;
        const [{ star }] = layout.stars;
        const around = arcs(drawn(drawTelescope, state, view)).filter((a) => same(a, star));
        expect(around).toHaveLength(1);
        expect(layout.sigma).toBeLessThan(around[0].radius);
      }
    }
    expect(hidden).toBeGreaterThan(5);
  });

  // The largest discs there are: far stars measured from the ground, alone and in pairs.
  it('is drawn for RS Puppis under each instrument on the view of the widest layout', () => {
    // The view of 1440x900 is 410 px wide.
    for (const instrument of INSTRUMENT_IDS) {
      const state = computeState({ preset: 'rsPup', instrument });
      expect(telescopeLayout(state, { width: 410, height: 494 }).sigmaHidden, instrument).toBe(
        false,
      );
    }
  });

  it('stays inside the view and off the scale bar and its text', () => {
    const distances = [10, 300, 1112, 1200, 3000, 9000, 10000];
    let largest = 0;
    for (const view of [...SIZES, { width: 282, height: 300 }, { width: 700, height: 640 }]) {
      for (const parsecs of distances) {
        for (const second of [null, ...distances.map((other) => ({ parsecs: other }))]) {
          for (const [time, latitude] of [
            [0, Math.PI / 2],
            [3, 0],
            [6, -Math.PI / 2],
            [9, 0.7],
          ]) {
            const state = computeState({ parsecs, second, time, latitude, instrument: 'ground' });
            const layout = telescopeLayout(state, view);
            if (layout.sigmaHidden) continue;
            largest = Math.max(largest, layout.sigma / view.width);
            // The corner of the scale bar and of its text. (The magnification, above, can be
            // reached by a disc of a star near a pole of the ecliptic; it has a ground of its own.)
            const note = { left: 0, top: layout.bar.y - 24, right: layout.bar.x + 64 };
            for (const { star } of layout.stars) {
              expect(star.x - layout.sigma).toBeGreaterThanOrEqual(0);
              expect(star.x + layout.sigma).toBeLessThanOrEqual(view.width);
              expect(star.y - layout.sigma).toBeGreaterThanOrEqual(0);
              expect(star.y + layout.sigma).toBeLessThanOrEqual(view.height);
              const dx = star.x - Math.min(Math.max(star.x, note.left), note.right);
              const dy = star.y - Math.min(Math.max(star.y, note.top), view.height);
              expect(Math.hypot(dx, dy)).toBeGreaterThan(layout.sigma);
            }
          }
        }
      }
    }
    expect(largest).toBeGreaterThan(0.2);
  });
});

describe('drawing', () => {
  const size = SIZES[0];
  const stars = generateStars({ seed: 1, count: 20, ...size });

  it('is a pure function of the state, and writes no text', () => {
    for (const draw of [drawTop, drawTelescope]) {
      const states = [
        computeState(),
        computeState({ marks: true, second: { parsecs: 5 }, preset: 'rsPup' }),
        computeState({ time: 0, latitude: 0 }),
      ];
      for (const state of states) {
        const [a, b] = [recorder(), recorder()];
        draw(a.ctx, state, size, stars);
        draw(b.ctx, state, size, stars);
        expect(a.log).toEqual(b.log);
        expect(a.log.length).toBeGreaterThan(40);
        expect(a.log.filter(([name]) => /Text/.test(name))).toEqual([]);
      }
      const [first, other] = [recorder(), recorder()];
      draw(first.ctx, computeState({ time: 1 }), size, stars);
      draw(other.ctx, computeState({ time: 2 }), size, stars);
      expect(first.log).not.toEqual(other.log);
    }
  });

  it('names its labels', () => {
    expect(TOP_LABELS).toEqual(['sun', 'earth', 'star', 'second', 'background', 'angle']);
    expect(TELESCOPE_LABELS).toEqual(['star', 'second']);
  });
});
