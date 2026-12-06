/**
 * The two views of SIM-013, each a pure function of the state and the size of its canvas. They
 * draw no text: the names are a DOM layer, placed at fixed offsets (PL-4.7).
 *
 * View from above (from the north pole of the ecliptic): the Sun, the orbit of the Earth, the
 * Earth, the star straight above the Sun, and the band of distant stars. The star is drawn at a
 * distance compressed logarithmically, far nearer than it is; the view does not show how high
 * above the plane of the orbit it stands.
 *
 * Telescope view: the sky around the direction from the Sun to the star, north of the ecliptic
 * up and east to the left, to one scale in both directions. The background stars are an
 * illustration. With a second star the two are drawn one above the other.
 */
import { DISTANCE_RANGE, orbitAngleAt } from '../core/parallax-state.js';
import { drawStars } from './starfield.js';

/** @typedef {{ x: number, y: number }} Point */
/** @typedef {{ width: number, height: number }} Size */
/** @typedef {ReturnType<typeof import('../core/parallax-state.js').computeState>} State */
/** @typedef {import('./labels.js').Anchor} Anchor */
/** @typedef {import('./starfield.js').Star} Star */

export const TOP_LABELS = Object.freeze(['sun', 'earth', 'star', 'second', 'background', 'angle']);
export const TELESCOPE_LABELS = Object.freeze(['star', 'second']);

const COLOURS = Object.freeze({
  sun: '#ffd166',
  earth: '#4da3ff',
  orbit: '#5a6e93',
  star: '#fff3b0',
  second: '#9be5ff',
  sight: '#e4b66b',
  mark: '#aab4c8',
  band: '#131f36',
  uncertainty: '#ff8f70',
  /** The dark edge of a line or a point that lies on a disc: the colour of the stage. */
  edge: '#080f1c',
  bar: '#edf3fa',
});

const SUN_RADIUS = 8;
const EARTH_RADIUS = 6;
const STAR_RADIUS = 5;
/** The mark of a star inside the disc of its uncertainty. */
const RINGED_RADIUS = 1.5;
/** The smallest radius of that disc that can be told from the mark, px. */
const RING_FROM = 3;
/** How opaque the disc of the uncertainty is (owner, 2026-12-05). */
const DISC_ALPHA = 0.5;
/** The width of the dark edge on each side of a line over a disc, px. */
const EDGE = 1;

/** Heights of the view from above, as shares of its height. */
const SUN_AT = 0.74;
const BAND = 0.12;
const NEAREST_AT = 0.44;
const FARTHEST_AT = 0.2;
/** The radius of the drawn orbit, as the largest shares of the width and the height. */
const ORBIT_WIDTH = 0.28;
const ORBIT_HEIGHT = 0.16;
const ARC_RADIUS = 14;
/** Where the lines of sight end in the band, below its name, as a share of its height. */
const SIGHT_END = 0.85;

/**
 * Where a star stands in the view from above: equal ratios of distance, equal steps.
 * @param {number} parsecs @param {Size} size
 */
function heightOf(parsecs, { height }) {
  const share =
    Math.log(parsecs / DISTANCE_RANGE.min) / Math.log(DISTANCE_RANGE.max / DISTANCE_RANGE.min);
  return height * (NEAREST_AT + (FARTHEST_AT - NEAREST_AT) * share);
}

/** @param {State} state @param {Size} size */
export function topLayout(state, size) {
  const { width, height } = size;
  const sun = { x: width / 2, y: height * SUN_AT };
  const orbit = Math.min(width * ORBIT_WIDTH, height * ORBIT_HEIGHT);
  const bandBottom = height * BAND;
  const earthAt = (/** @type {number} */ angle) => ({
    x: sun.x - orbit * Math.sin(angle),
    y: sun.y - orbit * Math.cos(angle),
  });
  /** The line of sight from the Earth through a star, up into the band. */
  const through = (/** @type {Point} */ from, /** @type {Point} */ star) => {
    const times = (from.y - bandBottom * SIGHT_END) / (from.y - star.y);
    return { x: from.x + times * (star.x - from.x), y: bandBottom * SIGHT_END };
  };
  const earth = earthAt(state.orbitAngle);
  const star = { x: sun.x, y: heightOf(state.parsecs, size) };
  const second = state.second && { x: sun.x, y: heightOf(state.second.parsecs, size) };
  const marks = state.marks
    ? {
        positions: [3, 9].map((month) => {
          const at = earthAt(orbitAngleAt(month));
          return { earth: at, sight: through(at, star) };
        }),
        /** Half the angle between the two lines, as drawn. */
        half: Math.atan(orbit / (sun.y - star.y)),
      }
    : null;
  /** @type {Record<string, Anchor>} */
  const anchors = {
    sun: { ...sun, radius: SUN_RADIUS, side: 'below' },
    earth: { ...earth, radius: EARTH_RADIUS, side: 'below' },
    star: { ...star, radius: STAR_RADIUS + 2, side: 'right' },
    background: { x: 0, y: bandBottom / 2, radius: 4, side: 'right' },
  };
  // Farther from its star than the first, so that it passes beside the name of the angle.
  if (second) anchors.second = { ...second, radius: STAR_RADIUS + 7, side: 'left' };
  if (marks) anchors.angle = { ...star, radius: ARC_RADIUS, side: 'below' };
  return {
    sun,
    orbit,
    bandBottom,
    earth,
    star,
    sight: through(earth, star),
    second: second && { star: second, sight: through(earth, second) },
    marks,
    anchors,
  };
}

/** With two stars, the heights of their places, as shares of the height of the view. */
const STACKED = [0.32, 0.68];
/** With two stars, half the field is no more than this share of the height of the view. */
const STACKED_HALF = 0.31;
/**
 * With one star, half the field is no more than this share of the width and of the height: a
 * little under a half, so that the largest disc of uncertainty, at the end of the widest path,
 * still lies inside the view.
 */
const SINGLE_HALF = 0.49;
/** The scale bar: its distance from the left and the lower edge. */
const BAR_INSET = { x: 10, y: 12 };

/** @param {State} state @param {Size} size */
export function telescopeLayout(state, size) {
  const { width, height } = size;
  const half = Math.min(width * SINGLE_HALF, height * (state.second ? STACKED_HALF : SINGLE_HALF));
  /** Pixels per radian. */
  const scale = half / state.fieldHalfWidth;
  const shown = state.second ? [state, state.second] : [state];
  const stars = shown.map((one, index) => {
    const centre = {
      x: width / 2,
      y: height * (shown.length > 1 ? STACKED[index] : 0.5),
    };
    // East to the left, north up.
    const place = (/** @type {Point} */ offset) => ({
      x: centre.x - offset.x * scale,
      y: centre.y - offset.y * scale,
    });
    const quarter = Math.floor(one.path.length / 4);
    return {
      centre,
      star: place(one.offset),
      path: one.path.map(place),
      traced: one.traced.map(place),
      marks: state.marks ? [place(one.path[quarter]), place(one.path[3 * quarter])] : null,
    };
  });
  const sigma = state.sigma * scale;
  const barAngle = state.fieldHalfWidth / 2;
  return {
    scale,
    stars,
    sigma,
    sigmaHidden: sigma < RING_FROM,
    bar: {
      x: BAR_INSET.x,
      y: height - BAR_INSET.y,
      length: barAngle * scale,
      arcsec: barAngle / (Math.PI / 648000),
    },
  };
}

/**
 * The names of the stars: the first above its star, the second below.
 * @param {ReturnType<typeof telescopeLayout>} layout
 * @returns {Record<string, Anchor>}
 */
export function telescopeAnchors({ stars }) {
  return Object.fromEntries(
    stars.map(({ star }, index) => [
      TELESCOPE_LABELS[index],
      { ...star, radius: STAR_RADIUS + 1, side: index === 0 ? 'above' : 'below' },
    ]),
  );
}

/**
 * @param {CanvasRenderingContext2D} ctx @param {Point[]} points @param {string} colour
 * @param {number} width @param {number[]} [dash]
 */
function line(ctx, points, colour, width, dash = []) {
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** @param {CanvasRenderingContext2D} ctx @param {Point} at @param {number} radius @param {string} fill */
function disc(ctx, { x, y }, radius, fill) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
}

/**
 * @param {CanvasRenderingContext2D} ctx @param {Point} at @param {number} radius
 * @param {string} colour @param {number[]} [dash] @param {number} [width]
 */
function ring(ctx, { x, y }, radius, colour, dash = [], width = 1.25) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}

/**
 * The view from above. `stars` fills the band of distant stars.
 * @param {CanvasRenderingContext2D} ctx @param {State} state @param {Size} size
 * @param {Star[]} stars Generated for the whole view.
 */
export function drawTop(ctx, state, size, stars) {
  const layout = topLayout(state, size);
  const { sun, orbit, bandBottom, earth, star, second, marks } = layout;
  ctx.clearRect(0, 0, size.width, size.height);
  ctx.fillStyle = COLOURS.band;
  ctx.fillRect(0, 0, size.width, bandBottom);
  drawStars(
    ctx,
    stars.map((s) => ({ ...s, y: (s.y / size.height) * bandBottom })),
  );
  ring(ctx, sun, orbit, COLOURS.orbit, [3, 4]);
  if (marks) {
    for (const mark of marks.positions) {
      line(ctx, [mark.earth, mark.sight], COLOURS.mark, 1, [5, 4]);
      ring(ctx, mark.earth, EARTH_RADIUS, COLOURS.mark);
    }
    ctx.beginPath();
    ctx.arc(star.x, star.y, ARC_RADIUS, Math.PI / 2 - marks.half, Math.PI / 2 + marks.half);
    ctx.strokeStyle = COLOURS.bar;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  if (second) {
    line(ctx, [earth, second.sight], COLOURS.second, 1.25);
    disc(ctx, second.sight, 3, COLOURS.second);
    disc(ctx, second.star, STAR_RADIUS - 1, COLOURS.second);
  }
  line(ctx, [earth, layout.sight], COLOURS.sight, 1.5);
  // Where the line of sight meets the band: where the star is seen against the distant stars.
  disc(ctx, layout.sight, 3, COLOURS.star);
  disc(ctx, star, STAR_RADIUS, COLOURS.star);
  disc(ctx, sun, SUN_RADIUS, COLOURS.sun);
  disc(ctx, earth, EARTH_RADIUS, COLOURS.earth);
}

/** The colour of a star of the telescope view. @param {number} index */
const starColour = (index) => (index === 0 ? COLOURS.star : COLOURS.second);

/**
 * The area of the uncertainty around a star: a disc in its colour, with a thin outline.
 * @param {CanvasRenderingContext2D} ctx @param {Point} at @param {number} radius
 * @param {string} colour
 */
function area(ctx, at, radius, colour) {
  ctx.globalAlpha = DISC_ALPHA;
  disc(ctx, at, radius, colour);
  ctx.globalAlpha = 1;
  ring(ctx, at, radius, COLOURS.uncertainty, [], 1);
}

/**
 * The telescope view.
 * @param {CanvasRenderingContext2D} ctx @param {State} state @param {Size} size
 * @param {Star[]} stars The background, an illustration.
 */
export function drawTelescope(ctx, state, size, stars) {
  const layout = telescopeLayout(state, size);
  ctx.clearRect(0, 0, size.width, size.height);
  drawStars(ctx, stars);
  const discs = !layout.sigmaHidden;
  // The areas first, so that nothing of either star is lost under them.
  if (discs) {
    layout.stars.forEach(({ star }, index) => area(ctx, star, layout.sigma, starColour(index)));
  }
  /** A line of a star; over the discs with a dark edge, so that it reads as on the sky. */
  const path = (
    /** @type {Point[]} */ points,
    /** @type {string} */ colour,
    /** @type {number} */ width,
    /** @type {number[]} */ dash = [],
  ) => {
    if (discs) line(ctx, points, COLOURS.edge, width + 2 * EDGE, dash);
    line(ctx, points, colour, width, dash);
  };
  layout.stars.forEach((one, index) => {
    const colour = starColour(index);
    // The direction from the Sun to the star: the middle of its path.
    const { x, y } = one.centre;
    path(
      [
        { x: x - 5, y },
        { x: x + 5, y },
      ],
      COLOURS.mark,
      1,
    );
    path(
      [
        { x, y: y - 5 },
        { x, y: y + 5 },
      ],
      COLOURS.mark,
      1,
    );
    path(one.path, COLOURS.orbit, 1, [2, 4]);
    path(one.traced, colour, 2);
    if (one.marks) {
      path(one.marks, COLOURS.mark, 1, [5, 4]);
      for (const mark of one.marks) ring(ctx, mark, STAR_RADIUS, COLOURS.mark);
    }
    if (discs) {
      disc(ctx, one.star, RINGED_RADIUS + EDGE, COLOURS.edge);
      disc(ctx, one.star, RINGED_RADIUS, colour);
    } else {
      disc(ctx, one.star, STAR_RADIUS - index, colour);
    }
  });
  const { x, y, length } = layout.bar;
  line(
    ctx,
    [
      { x, y },
      { x: x + length, y },
    ],
    COLOURS.bar,
    2,
  );
  for (const end of [x, x + length]) {
    line(
      ctx,
      [
        { x: end, y: y - 4 },
        { x: end, y: y + 4 },
      ],
      COLOURS.bar,
      2,
    );
  }
}
