/**
 * The two views of SIM-008, one point-mass lens. Drawing is a pure function of state and size.
 * No text is drawn.
 *
 * Side view (flat): the source on the left, the lens in the middle, the observer on the right.
 * Heights are angles, enormously exaggerated: one Einstein radius of the preset at its own mass
 * is a slope of `DRAWN_SLOPE` as the observer sees it. Distances along the line of sight are not
 * to scale. Each path is straight far from the lens, with the directions of the lens equation,
 * and turns from one into the other over a region drawn far wider than it is.
 *
 * Observer's view: the images computed from the outline of the source, the lens in the middle.
 */
import { COLOURS as REFSDAL } from './refsdal-scene.js';
import { PRESETS, SOURCE_RADIUS } from '../core/lens-state.js';
import { drawStars } from './starfield.js';

/** The slope at which one Einstein radius of a preset is drawn in the side view. */
export const DRAWN_SLOPE = 0.16;
/**
 * Half the width of the region of bending, as a share of the length of the side view: as wide as
 * still lets every path pass the lens on its own side.
 */
const BEND_SHARE = 0.07;
/** The farthest a path or the source reaches from the axis, as a share of that length. */
const TALLEST = 0.36;
const PAD = Object.freeze({ side: 16, top: 20 });
const PATH_STEPS = 160;
const BEND_STEPS = 80;

/** Half the smaller side of the observer's view, in Einstein radii of the preset. */
const SKY_HALF = 3.8;
const BAR_LEAST = 36;
const BAR_MARGIN = Object.freeze({ side: 12, foot: 26 });
/** A path that passes close to the lens turns over a narrower region: this share of the square
 * of its angle in Einstein radii, so that the smooth bend takes almost nothing from its distance. */
const CLOSE_BEND = 1 / 6;
/** The mark of the lens, which gives way in size, not in place, to a path that passes close. */
const LENS_RADIUS = Object.freeze({ most: 4, least: 1, clear: 1.5 });

export const IMAGE_COLOURS = Object.freeze({ upper: REFSDAL.pulse, lower: REFSDAL.image });
const COLOURS = Object.freeze({
  axis: 'rgba(160, 180, 210, 0.45)',
  einstein: 'rgba(200, 175, 240, 0.8)',
  source: 'rgba(255, 248, 225, 0.9)',
  ghost: 'rgba(255, 248, 225, 0.16)',
  ghostEdge: 'rgba(255, 248, 225, 0.75)',
  lensGlow: 'rgba(240, 215, 168, 0.28)',
  bar: '#edf3fa',
});

export const SIDE_LABELS = Object.freeze(['source', 'lens', 'observer']);
export const SKY_LABELS = Object.freeze(['lens', 'ring', 'source', 'upper', 'lower', 'scale']);

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {{ x: number, y: number }} Point */
/** @typedef {import('../core/lens-state.js').Preset} Preset */
/** @typedef {ReturnType<typeof import('../core/lens-state.js').computeState>} State */
/** @typedef {import('./starfield.js').Star} Star */

/**
 * How many times the angles of the side view are larger than the real ones.
 * @param {Preset} preset
 */
export const exaggeration = (preset) => DRAWN_SLOPE / PRESETS[preset].einstein;

/**
 * One path of light: straight from the source towards the point of the lens plane at the height
 * `kink`, and straight from there to the observer, with the corner turned into a smooth bend.
 * The slope goes from the one direction to the other by a smooth step, which leaves both
 * straight parts exactly where the thin lens puts them.
 * @param {Point} from The source.
 * @param {Point} kink The corner in the lens plane.
 * @param {Point} to The observer.
 * @param {number} half Half the width of the bend.
 */
function lightPath(from, kink, to, half) {
  const before = (kink.y - from.y) / (kink.x - from.x);
  const after = (to.y - kink.y) / (to.x - kink.x);
  const start = kink.x - half;
  const end = kink.x + half;
  const entry = from.y + before * (start - from.x);
  const y = (/** @type {number} */ x) => {
    if (x <= start) return from.y + before * (x - from.x);
    if (x >= end) return to.y + after * (x - to.x);
    const t = (x - start) / (2 * half);
    return entry + 2 * half * (before * t + (after - before) * (t ** 3 - t ** 4 / 2));
  };
  const stretch = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n) =>
    Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n);
  const xs = [
    ...stretch(from.x, start, PATH_STEPS / 2),
    ...stretch(start, end, BEND_STEPS),
    ...stretch(end, to.x, PATH_STEPS / 2),
    to.x,
  ];
  return xs.map((x) => ({ x, y: y(x) }));
}

/**
 * Where everything of the side view sits on a stage, in logical pixels.
 * @param {State} state
 * @param {Size} size
 */
export function sideLayout(state, size) {
  // One scale along and across: the length gives way where the view is low.
  const length = Math.min(size.width - 2 * PAD.side, (size.height / 2 - PAD.top) / TALLEST);
  const left = (size.width - length) / 2;
  const axis = size.height / 2;
  const lens = { x: left + length / 2, y: axis, radius: 4 };
  const observer = { x: left + length, y: axis, radius: 7 };
  const source = {
    x: left,
    y: axis - DRAWN_SLOPE * state.offset * length,
    radius: DRAWN_SLOPE * SOURCE_RADIUS * length,
  };
  const half = BEND_SHARE * length;
  const paths = /** @type {const} */ (['upper', 'lower']).map((id) => {
    const theta = state.images[id] / state.thetaE0;
    const kink = { x: lens.x, y: axis - DRAWN_SLOPE * theta * (length / 2) };
    const apart = state.images[id] / state.thetaE;
    const bend = Math.min(half, CLOSE_BEND * apart * apart * length);
    return { id, points: lightPath(source, kink, observer, bend) };
  });
  const nearest = Math.min(
    ...paths.flatMap(({ points }) => points.map((q) => Math.hypot(q.x - lens.x, q.y - lens.y))),
  );
  lens.radius = Math.max(
    LENS_RADIUS.least,
    Math.min(LENS_RADIUS.most, nearest - LENS_RADIUS.clear),
  );
  return {
    length,
    axis: { from: { x: left, y: axis }, to: { x: observer.x, y: axis } },
    source,
    lens,
    observer,
    bend: half,
    paths,
    anchors: /** @type {Record<string, Point>} */ ({
      source: { x: source.x, y: source.y },
      lens: { x: lens.x, y: lens.y },
      observer: { x: observer.x, y: observer.y },
    }),
    sourceRadius: source.radius,
  };
}

/** The smallest of 1, 2 or 5 times a power of ten that is at least `least`. */
function roundUp(/** @type {number} */ least) {
  const power = 10 ** Math.floor(Math.log10(least));
  const lead = [1, 2, 5, 10].find((n) => n * power >= least * (1 - 1e-12));
  return /** @type {number} */ (lead) * power;
}

/**
 * Where everything of the observer's view sits on a stage, in logical pixels.
 * @param {State} state
 * @param {Size} size
 */
export function skyLayout(state, size) {
  const lens = { x: size.width / 2, y: size.height / 2 };
  const unit = Math.min(size.width, size.height) / 2 / SKY_HALF;
  const place = (/** @type {Point} */ p) => ({ x: lens.x + p.x * unit, y: lens.y - p.y * unit });
  const einstein = state.thetaRatio * unit;
  const source = state.undeflected
    ? { ...place({ x: 0, y: state.offset }), radius: SOURCE_RADIUS * unit }
    : null;
  const images = {
    upper: place({ x: 0, y: state.images.upper / state.thetaE0 }),
    lower: place({ x: 0, y: state.images.lower / state.thetaE0 }),
  };
  const perUnit = (state.thetaE0 * 648000) / Math.PI;
  const arcsec = roundUp((BAR_LEAST / unit) * perUnit);
  const scale = {
    x: BAR_MARGIN.side,
    y: size.height - BAR_MARGIN.foot,
    length: (arcsec / perUnit) * unit,
    arcsec,
  };
  const diagonal = einstein / Math.SQRT2;
  /** @type {Record<string, Point>} */
  const anchors = {
    lens: { ...lens },
    ring: { x: lens.x - diagonal, y: lens.y - diagonal },
    upper: images.upper,
    lower: images.lower,
    scale: { x: scale.x, y: scale.y },
  };
  if (source) anchors.source = { x: source.x, y: source.y };
  return {
    lens,
    unit,
    einstein,
    source,
    sourceRadius: SOURCE_RADIUS * unit,
    images,
    ring: state.outlines.ring,
    outlines: {
      upper: state.outlines.upper.map(place),
      lower: state.outlines.lower.map(place),
    },
    scale,
    anchors,
  };
}

/**
 * @typedef {(size: Size, layout: { sourceRadius: number }) => Point} Offset From the anchor to
 *   the top left corner of a label.
 */

/** @type {Record<string, Offset>} */
const SIDE_OFFSETS = {
  source: (s, { sourceRadius }) => ({ x: -10, y: -sourceRadius - s.height - 2 }),
  lens: (s) => ({ x: -s.width / 2, y: 10 }),
  observer: (s) => ({ x: 10 - s.width, y: 12 }),
};

/** @type {Record<string, Offset>} */
const SKY_OFFSETS = {
  // Below and left of the lens: clear of the names of the images, and a good gap from that of the
  // source.
  lens: (s) => ({ x: -s.width, y: 14 }),
  ring: (s) => ({ x: -s.width - 2, y: -s.height }),
  // Right of the source: the name of the lens, below left, is then never under it, wherever the
  // source passes.
  source: (s, { sourceRadius }) => ({ x: sourceRadius + 5, y: -s.height / 2 }),
  // Far enough above and below their images to pass the name of the source beside a faint one.
  upper: (s) => ({ x: 12, y: -s.height - 4 }),
  lower: () => ({ x: 12, y: 4 }),
  scale: () => ({ x: 0, y: 5 }),
};

/**
 * @param {Record<string, Offset>} offsets
 * @returns {(layout: { anchors: Record<string, Point>, sourceRadius: number },
 *   extents: Record<string, Size>) => Record<string, Point & Size>}
 */
const labelsOf = (offsets) => (layout, extents) =>
  Object.fromEntries(
    Object.entries(extents)
      .filter(([name]) => Object.hasOwn(layout.anchors, name))
      .map(([name, size]) => {
        const offset = offsets[name](size, layout);
        const at = layout.anchors[name];
        return [name, { x: at.x + offset.x, y: at.y + offset.y, ...size }];
      }),
  );

/** Where the labels go: each at one offset from what it names, for the whole run (PL-4.7). */
export const sideLabels = labelsOf(SIDE_OFFSETS);
export const skyLabels = labelsOf(SKY_OFFSETS);

/** @param {CanvasRenderingContext2D} ctx @param {Point[]} points */
function trace(ctx, points) {
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point[]} points
 * @param {string} colour
 * @param {number} width
 * @param {number[]} [dash]
 */
function line(ctx, points, colour, width, dash = []) {
  ctx.beginPath();
  trace(ctx, points);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}

/**
 * A closed edge of an image in the colours of the side view: what lies above the lens in the
 * colour of the upper path, what lies below in that of the lower one. A ring has both.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point[]} points
 * @param {number} middle The height of the lens.
 */
function edge(ctx, points, middle) {
  for (const id of /** @type {const} */ (['upper', 'lower'])) {
    let drawing = false;
    ctx.beginPath();
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length];
      const here = (p.y + q.y) / 2 <= middle === (id === 'upper');
      if (here) {
        if (!drawing) ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
      }
      drawing = here;
    });
    ctx.strokeStyle = IMAGE_COLOURS[id];
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point} centre
 * @param {number} radius
 * @param {string} fill
 */
function disc(ctx, { x, y }, radius, fill) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point} centre
 * @param {number} radius
 * @param {string} colour
 * @param {number[]} dash
 */
function circle(ctx, { x, y }, radius, colour, dash) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.25;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** The lens: a compact mass, drawn small, with a faint light around it so that it is found. */
function drawLens(
  /** @type {CanvasRenderingContext2D} */ ctx,
  /** @type {Point} */ at,
  /** @type {number} */ radius = LENS_RADIUS.most,
) {
  disc(ctx, at, 2.5 * radius, COLOURS.lensGlow);
  disc(ctx, at, radius, REFSDAL.elliptical);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {Star[]} stars
 */
export function drawSide(ctx, state, size, stars) {
  const layout = sideLayout(state, size);
  ctx.clearRect(0, 0, size.width, size.height);
  drawStars(ctx, stars);
  line(ctx, [layout.axis.from, layout.axis.to], COLOURS.axis, 1, [4, 5]);
  for (const { id, points } of layout.paths) line(ctx, points, IMAGE_COLOURS[id], 2);
  drawLens(ctx, layout.lens, layout.lens.radius);
  disc(ctx, layout.source, layout.source.radius, COLOURS.source);
  disc(ctx, layout.observer, layout.observer.radius, REFSDAL.earth);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {Star[]} stars
 */
export function drawSky(ctx, state, size, stars) {
  const layout = skyLayout(state, size);
  ctx.clearRect(0, 0, size.width, size.height);
  drawStars(ctx, stars);
  circle(ctx, layout.lens, layout.einstein, COLOURS.einstein, [5, 5]);
  // Under the images: a faint one close to a light lens is not hidden by the mark.
  drawLens(ctx, layout.lens);

  const { upper, lower } = layout.outlines;
  const closed = (/** @type {Point[]} */ points) => {
    trace(ctx, points);
    ctx.closePath();
  };
  ctx.fillStyle = COLOURS.source;
  if (layout.ring) {
    // The source covers the lens: one ring between the two mapped edges.
    ctx.beginPath();
    closed(upper);
    closed(lower);
    ctx.fill('evenodd');
  } else {
    for (const points of [upper, lower]) {
      ctx.beginPath();
      closed(points);
      ctx.fill();
    }
  }
  for (const outline of [upper, lower]) edge(ctx, outline, layout.lens.y);

  if (layout.source) {
    disc(ctx, layout.source, layout.source.radius, COLOURS.ghost);
    circle(ctx, layout.source, layout.source.radius, COLOURS.ghostEdge, [3, 3]);
  }

  const { x, y, length } = layout.scale;
  for (const part of [
    [
      { x, y },
      { x: x + length, y },
    ],
    [
      { x, y: y - 3 },
      { x, y: y + 3 },
    ],
    [
      { x: x + length, y: y - 3 },
      { x: x + length, y: y + 3 },
    ],
  ]) {
    line(ctx, part, COLOURS.bar, 1.5);
  }
}
