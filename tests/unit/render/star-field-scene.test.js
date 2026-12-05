import { describe, it, expect } from 'vitest';
import {
  COLOURS,
  CUTOUT_PIXELS,
  RING,
  STAGE_MARK,
  curveLayout,
  drawBadge,
  cutoutSource,
  drawCurve,
  drawCutout,
  drawStage,
  labelPosition,
  stageLayout,
} from '../../../site/lib/render/star-field-scene.js';
import {
  ERUPTION,
  SCATTER,
  createStars,
  dipShape,
  sceneState,
} from '../../../site/lib/core/star-field-state.js';

const IMAGE = { width: 500, height: 500 };
const SIZES = [
  { width: 480, height: 480 },
  { width: 590, height: 590 },
  { width: 358, height: 358 },
];
const CURVE = { width: 320, height: 64 };
/** The colours the page hands over, one for each state. */
const STATES = { one: '#d00000', candidate: '#c07000', repeated: '#108030', symbol: '#ffffff' };
const objects = Array.from({ length: 36 }, (_, i) => ({
  x: 60.5 + 76 * (i % 6),
  y: 60 + 76 * Math.floor(i / 6),
  area: i % 2 ? 3 : 20,
  width: 5,
  height: 5,
  brightness: 1000 - i,
}));
const stars = () => createStars(objects, { ...IMAGE, seed: 20261217 });
const at = (time, selected) => sceneState(stars(), time, selected);
/** The first day of the first dip of a star. */
const first = (number) => stars()[number - 1].first;
/** A moment inside the first dip of each star. */
const duringDips = () => stars().map((star) => star.first + star.length / 2);

/** A canvas context that records every call, with the styles in force at the time. */
function recorder() {
  const log = [];
  const style = {};
  const ctx = new Proxy(
    {},
    {
      get:
        (_target, name) =>
        (...args) =>
          void log.push({ call: String(name), args, style: { ...style } }),
      set: (_target, name, value) => ((style[name] = value), true),
    },
  );
  return { ctx, log };
}

const drawn = (draw, ...args) => {
  const { ctx, log } = recorder();
  draw(ctx, ...args);
  return log;
};

/** The circles that were filled or stroked, with their colour and opacity. */
function circles(log, how) {
  let path = [];
  const found = [];
  for (const { call, args, style } of log) {
    if (call === 'beginPath') path = [];
    if (call === 'arc') path.push(args);
    if (call === how) {
      for (const [x, y, radius] of path) {
        found.push({ x, y, radius, alpha: style.globalAlpha, colour: style[`${how}Style`] });
      }
    }
  }
  return found;
}

const stage = (time, size = SIZES[0], selected) =>
  drawn(drawStage, at(time, selected), size, IMAGE, STATES);
/** The circles around stars on the stage, apart from what the marks of the states draw. */
const ringsOf = (log) =>
  circles(log, 'stroke').filter(({ radius }) => radius === RING.radius || radius === RING.chosen);
const discsOf = (log) => circles(log, 'fill').filter(({ colour }) => colour === COLOURS.disc);

describe('star field renderer: the stage', () => {
  it('draws the whole image first, to the size of the stage', () => {
    for (const size of SIZES) {
      const calls = stage(0, size).filter(({ call }) => call === 'drawImage');
      expect(calls).toHaveLength(1);
      expect(calls[0].args).toEqual([IMAGE, 0, 0, size.width, size.height]);
      expect(calls[0].style.globalAlpha).toBe(1);
      // Enlarged without smoothing: the pixels of the picture are seen (A8).
      expect(calls[0].style.imageSmoothingEnabled).toBe(false);
    }
  });

  it('adds nothing to the image at the start', () => {
    const log = stage(0);
    expect(circles(log, 'fill')).toEqual([]);
    expect(circles(log, 'stroke')).toEqual([]);
    expect(log.filter(({ call }) => call === 'translate')).toEqual([]);
  });

  it('places discs and circles at the star, to the scale of the stage', () => {
    for (const size of SIZES) {
      const layout = stageLayout(at(400), size, IMAGE);
      const scale = size.width / IMAGE.width;
      layout.forEach((place, i) => {
        expect(place.number).toBe(i + 1);
        expect(place.x).toBeCloseTo(stars()[i].x * scale, 9);
        expect(place.y).toBeCloseTo(stars()[i].y * scale, 9);
        // Wider than the star, so that its glow dims with it on a small screen (A40).
        const own = Math.max(4.5, 1.7 * Math.sqrt(stars()[i].area / Math.PI));
        expect(place.disc).toBeCloseTo(own * scale, 9);
      });
    }
  });

  it('draws a dark disc on a star below its normal light only, as opaque as it is dim', () => {
    for (const time of [...duringDips(), 0, 20, 130, 400]) {
      const state = at(time);
      const discs = discsOf(stage(time));
      const below = (star) => star.brightness < 1 - 1e-9;
      const dimmed = state.stars.filter(below);
      const places = stageLayout(state, SIZES[0], IMAGE).filter((_, i) => below(state.stars[i]));
      expect(discs.map((d) => [d.x, d.y])).toEqual(places.map((place) => [place.x, place.y]));
      discs.forEach((disc, i) => {
        expect(disc.colour).toBe(COLOURS.disc);
        // The picture carries the dip and the variation, never the scatter of the curve (A45).
        expect(disc.alpha).toBeCloseTo(1 - dimmed[i].brightness, 9);
      });
    }
  });

  it('circles the discovered stars only, in the colour of their state (A17)', () => {
    for (const time of [first(1), first(1) + 2, 70, 300, 400]) {
      const found = at(time).stars.filter((star) => star.discovered);
      const rings = ringsOf(stage(time));
      expect(rings.map((ring) => ring.colour)).toEqual(found.map((star) => STATES[star.status]));
      for (const ring of rings) expect(ring).toMatchObject({ radius: RING.radius, alpha: 1 });
    }
    expect(RING.width).toBe(3);
  });

  it('draws the circle in the moment the first dip begins (A26)', () => {
    expect(ringsOf(stage(first(1)))).toHaveLength(0);
    expect(ringsOf(stage(first(1) + 0.001))).toHaveLength(1);
  });

  it('gives the chosen star a second ring', () => {
    const time = first(3) + 1;
    const rings = ringsOf(stage(time, SIZES[0], 2));
    expect(rings).toHaveLength(4);
    const chosen = stageLayout(at(time), SIZES[0], IMAGE)[1];
    const own = rings.filter((r) => r.x === chosen.x && r.y === chosen.y);
    expect(new Set(own.map((r) => r.colour)).size).toBe(1);
    expect(own.map((r) => r.radius).sort((a, b) => a - b)).toEqual([RING.radius, RING.chosen]);
  });

  it('keeps the number of a star at one place: above and right of its circle', () => {
    const label = { width: 10, height: 17 };
    for (const size of SIZES) {
      for (const place of stageLayout(at(400), size, IMAGE)) {
        const corner = labelPosition(place, label);
        expect(corner.x).toBeGreaterThan(place.x);
        expect(corner.y + label.height).toBeLessThan(place.y);
        expect(corner.x - place.x).toBeCloseTo(place.y - corner.y - label.height, 9);
        // The eligibility margin keeps ring and number inside the stage.
        expect(corner.y).toBeGreaterThanOrEqual(0);
        expect(corner.x + label.width).toBeLessThanOrEqual(size.width);
      }
    }
  });

  it('sets the mark of the state below and right of each circle, always there (A34)', () => {
    expect(STAGE_MARK).toBe(14);
    const offsets = new Set();
    for (const size of SIZES) {
      for (const time of [first(1) + 2, 70, 300, 400]) {
        const state = at(time, 1);
        const layout = stageLayout(state, size, IMAGE);
        const found = layout.filter((_, i) => state.stars[i].discovered);
        const log = stage(time, size, 1);
        const moves = log.filter(({ call }) => call === 'translate').map(({ args }) => args);
        expect(moves).toEqual(found.map(({ mark }) => [mark.x, mark.y]));
        for (const place of found) {
          const x = place.mark.x + STAGE_MARK / 2 - place.x;
          const y = place.mark.y + STAGE_MARK / 2 - place.y;
          expect(x).toBeCloseTo(y, 9);
          offsets.add(x.toFixed(6));
          expect(place.mark.x + STAGE_MARK).toBeLessThanOrEqual(size.width);
          expect(place.mark.y + STAGE_MARK).toBeLessThanOrEqual(size.height);
        }
        // The ground of each mark is in the colour of the state of its star.
        const grounds = circles(log, 'fill').filter(({ radius }) => radius === STAGE_MARK / 2);
        expect(grounds.map(({ colour }) => colour)).toEqual(
          state.stars.filter((star) => star.discovered).map((star) => STATES[star.status]),
        );
        // Nothing of the picture is wiped to make room for a mark.
        expect(log.filter(({ call }) => call === 'clearRect')).toHaveLength(1);
      }
    }
    expect([...offsets]).toEqual([(RING.radius * Math.SQRT1_2 + STAGE_MARK / 2).toFixed(6)]);
  });

  it('draws the same frame from the same state', () => {
    expect(stage(70.5, SIZES[1], 1)).toEqual(stage(70.5, SIZES[1], 1));
  });
});

describe('star field renderer: the cut-out', () => {
  it('copies the 12 pixels around the star from the image, without smoothing', () => {
    expect(CUTOUT_PIXELS).toBe(12);
    for (const star of at(400).stars) {
      const source = cutoutSource(star);
      expect(source).toEqual({ x: Math.round(star.x) - 6, y: Math.round(star.y) - 6 });
      const [first] = drawn(drawCutout, star, IMAGE, 64).filter((c) => c.call === 'drawImage');
      expect(first.args).toEqual([IMAGE, source.x, source.y, 12, 12, 0, 0, 64, 64]);
      expect(first.style.imageSmoothingEnabled).toBe(false);
      expect(first.style.globalAlpha).toBe(1);
    }
  });

  it('carries the disc of the image at the same moments', () => {
    for (const time of duringDips()) {
      for (const star of at(time).stars) {
        const discs = discsOf(drawn(drawCutout, star, IMAGE, 64));
        expect(discs).toHaveLength(star.brightness < 1 - 1e-9 ? 1 : 0);
        for (const disc of discs) {
          const source = cutoutSource(star);
          expect(disc.x).toBeCloseTo(((star.x - source.x) * 64) / 12, 9);
          expect(disc.y).toBeCloseTo(((star.y - source.y) * 64) / 12, 9);
          expect(disc.alpha).toBeCloseTo(1 - star.brightness, 9);
        }
      }
    }
  });
});

describe('star field renderer: the steps of the moon (A63)', () => {
  it('dims picture and cut-out by a third of the depth on each step, before or after', () => {
    const star = stars().find((one) => one.kind === 'moon');
    let steps = 0;
    for (let n = 0; n < 5; n++) {
      const shape = dipShape(star, n);
      for (let i = 1; i < shape.length; i++) {
        if (![shape[i - 1], shape[i]].every((c) => Math.abs(c.level - 1 / 3) < 1e-9)) continue;
        steps += 1;
        const time = star.first + n * star.period + (shape[i - 1].t + shape[i].t) / 2;
        const state = at(time);
        const place = stageLayout(state, SIZES[0], IMAGE)[star.number - 1];
        const onStage = discsOf(stage(time)).find((disc) => disc.x === place.x);
        const [inCutout] = discsOf(drawn(drawCutout, state.stars[star.number - 1], IMAGE, 64));
        for (const disc of [onStage, inCutout]) expect(disc.alpha).toBeCloseTo(star.depth / 3, 9);
      }
    }
    expect(steps).toBe(4);
  });
});

describe('star field renderer: the eruption (A61)', () => {
  const erupting = () => stars().find((star) => star.eruption);
  const peak = () => erupting().eruption.at + 0.06 * erupting().eruption.length;
  const light = (log) => circles(log, 'fill').filter(({ colour }) => colour === COLOURS.flare);

  it('lies as a light disc over the star on the stage and in its cut-out, as strong as the excess', () => {
    const state = at(peak());
    const index = erupting().number - 1;
    const place = stageLayout(state, SIZES[0], IMAGE)[index];
    const onStage = light(stage(peak()));
    const inCutout = light(drawn(drawCutout, state.stars[index], IMAGE, 64));
    expect(onStage).toHaveLength(1);
    expect(inCutout).toHaveLength(1);
    expect([onStage[0].x, onStage[0].y, onStage[0].radius]).toEqual([place.x, place.y, place.disc]);
    for (const [disc] of [onStage, inCutout]) {
      expect(disc.alpha).toBeCloseTo(state.stars[index].brightness - 1, 9);
      expect(disc.alpha).toBeLessThanOrEqual(0.2);
    }
    expect(discsOf(drawn(drawCutout, state.stars[index], IMAGE, 64))).toEqual([]);
    for (const time of [0, erupting().eruption.at - 1, 400]) expect(light(stage(time))).toEqual([]);
  });

  it('has room on the axis of every curve for the eruption and the scatter above it', () => {
    const { y } = curveLayout(CURVE);
    expect(y(1 + ERUPTION.height + SCATTER.most)).toBeGreaterThanOrEqual(3);
  });
});

describe('star field renderer: the light curve', () => {
  const points = (log) =>
    log.filter(({ call }) => call === 'moveTo' || call === 'lineTo').map(({ args }) => args);

  it('has one fixed pair of axes for every star and every moment', () => {
    const { x, y } = curveLayout(CURVE);
    expect(x(0)).toBeGreaterThanOrEqual(0);
    expect(x(400)).toBeLessThanOrEqual(CURVE.width);
    expect(x(200)).toBeCloseTo((x(0) + x(400)) / 2, 9);
    expect(y(1)).toBeGreaterThanOrEqual(0);
    expect(y(0)).toBeLessThanOrEqual(CURVE.height);
    expect(y(1)).toBeLessThan(y(0.4));
    expect(y(0.4)).toBeLessThan(y(0));
  });

  it('draws the recorded points, with their scatter, and nothing before discovery', () => {
    const { x, y } = curveLayout(CURVE);
    for (const time of [0, 15, 130.5, 400]) {
      for (const star of at(time).stars) {
        const line = points(drawn(drawCurve, star, CURVE));
        expect(line).toEqual(star.curve.map((p) => [x(p.t), y(p.recorded)]));
      }
    }
  });

  it('draws the same curve from the same state', () => {
    const star = at(250).stars[2];
    expect(drawn(drawCurve, star, CURVE)).toEqual(drawn(drawCurve, star, CURVE));
  });
});

describe('star field renderer: the mark of a state', () => {
  const badge = (status) => drawn(drawBadge, status, 22, STATES);
  const shape = (log) =>
    log
      .filter(({ call }) => ['moveTo', 'lineTo', 'arc'].includes(call))
      .map(({ call, args }) => [call, ...args]);

  it('is empty before a star is found', () => {
    expect(badge(null).map(({ call }) => call)).toEqual(['clearRect']);
  });

  it('is a round ground in the colour of the state with a white symbol on it', () => {
    for (const status of ['one', 'candidate', 'repeated']) {
      const [ground] = circles(badge(status), 'fill');
      expect(ground).toMatchObject({ x: 11, y: 11, radius: 11, colour: STATES[status] });
      const strokes = badge(status).filter(({ call }) => call === 'stroke');
      expect(strokes.length).toBeGreaterThan(0);
      for (const { style } of strokes) expect(style.strokeStyle).toBe(STATES.symbol);
    }
  });

  /** The strokes of the symbol on a mark of 22 pixels: its lines and its bows. */
  const symbol = (status) => {
    const lines = [];
    let from = null;
    let bows = 0;
    const log = badge(status);
    for (const { call, args } of log.slice(log.findIndex(({ call }) => call === 'fill') + 1)) {
      if (call === 'arc') bows += 1;
      if (call === 'lineTo' && from) lines.push([from, args]);
      if (call === 'moveTo' || call === 'lineTo') from = args;
    }
    return { lines, bows };
  };
  const slope = ([[x1, y1], [x2, y2]]) => Math.sign((x2 - x1) * (y2 - y1));

  it('draws a cross for one dip, a question mark for a candidate, a tick for the third (A36)', () => {
    // A cross: two strokes of equal length through the middle, one falling and one rising.
    const cross = symbol('one');
    expect(cross.bows).toBe(0);
    expect(cross.lines).toHaveLength(2);
    expect(cross.lines.map(slope).sort()).toEqual([-1, 1]);
    for (const [[x1, y1], [x2, y2]] of cross.lines) {
      expect((x1 + x2) / 2).toBeCloseTo(11, 9);
      expect((y1 + y2) / 2).toBeCloseTo(11, 9);
    }
    // A question mark: a bow on top, a stem under it and a dot apart, all on the middle line.
    const question = symbol('candidate');
    expect(question.bows).toBe(1);
    const dot = question.lines.at(-1);
    expect(dot.map(([x]) => x)).toEqual([11, 11]);
    expect(Math.min(...dot.map(([, y]) => y))).toBeGreaterThan(11);
    // A tick: down to its lowest point, then further up to the right.
    const tick = symbol('repeated');
    expect(tick.bows).toBe(0);
    expect(tick.lines).toHaveLength(2);
    const [[start, low], [again, end]] = tick.lines;
    expect(again).toEqual(low);
    expect(start[0]).toBeLessThan(low[0]);
    expect(low[0]).toBeLessThan(end[0]);
    expect(low[1]).toBeGreaterThan(start[1]);
    expect(end[1]).toBeLessThan(start[1]);
  });

  it('tells the three states apart by the symbol alone, drawn without any text', () => {
    const shapes = ['one', 'candidate', 'repeated'].map((status) =>
      JSON.stringify(shape(badge(status))),
    );
    expect(new Set(shapes).size).toBe(3);
    const calls = ['one', 'candidate', 'repeated'].flatMap((status) => badge(status));
    expect(calls.filter(({ call }) => /Text/.test(call))).toEqual([]);
  });
});
