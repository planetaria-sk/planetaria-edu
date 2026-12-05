/**
 * The drawings of SIM-007: the two stars on the sky, the same two with their distances, and the
 * chart of both light curves. Each is a pure function of state and size. No text is drawn.
 *
 * Not to scale: the sky (two points at fixed places, each with the same blur, however far or
 * bright the star) and the markers in the view with distances, whose axis is logarithmic. Only
 * the brightness of a point on the sky follows the model, by `drawnBrightness`.
 */

import { DISTANCE_RANGE, RUN, magnitudeAt } from '../core/cepheid-state.js';
import { SECONDS_PER_DAY } from '../physics/constants.js';

export const STAR_COLOURS = Object.freeze({ a: '#e4b66b', b: '#7fd1f0' });
/** The radius of the blur of a point on the sky: one for every star and every state. */
export const GLOW_RADIUS = 16;
const MARKER_RADIUS = 6;
const POINT_RADIUS = 4;
const TURN = 2 * Math.PI;
const AXIS = '#aab4c8';
const GRID = 'rgba(170, 180, 200, 0.2)';
const SIGHT = 'rgba(170, 180, 200, 0.45)';
const CURSOR = 'rgba(237, 243, 250, 0.6)';
const OBSERVER = '#edf3fa';
const NAMES = /** @type {const} */ (['a', 'b']);
const DASH = [6, 4];
const DIM = 0.35;
/** Points of a curve over the run: 24 in the shortest period. */
const SAMPLES = 1440;
const DAY_STEP = 20;
const DISTANCE_TICKS = [500, 1000, 2000, 5000, 10000, 20000];

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {import('./labels.js').Anchor & { name: string }} Label */
/** @typedef {ReturnType<typeof import('../core/cepheid-state.js').computeState>} State */

/** The two stars as seen: the same places in every state. @param {Size} size */
export function skyLayout({ width, height }) {
  const stars = NAMES.map((name, i) => ({
    name,
    x: (i === 0 ? 0.3 : 0.7) * width,
    y: 0.45 * height,
    radius: GLOW_RADIUS,
  }));
  /** @type {Label[]} */
  const labels = stars.map((star) => ({ ...star, side: 'below' }));
  return { stars, labels };
}

/**
 * The observer at the left, one lane for each star, and its distance on a logarithmic axis that
 * starts to the right of the observer.
 * @param {State} state
 * @param {Size} size
 */
export function distanceLayout(state, { width, height }) {
  const axis = { from: 96, to: width - 30, y: height - 24 };
  const low = Math.log10(DISTANCE_RANGE.min);
  const span = Math.log10(DISTANCE_RANGE.max) - low;
  const x = (/** @type {number} */ distance) =>
    axis.from + ((Math.log10(distance) - low) / span) * (axis.to - axis.from);
  const observer = { x: 36, y: 0.4 * axis.y, radius: 5 };
  const stars = NAMES.map((name, i) => ({
    name,
    x: x(state.stars[name].distance),
    y: (i === 0 ? 0.26 : 0.68) * axis.y,
    radius: MARKER_RADIUS,
  }));
  /** @type {Label[]} */
  const labels = [
    { ...observer, name: 'observer', side: 'below' },
    ...stars.map((star) => ({ ...star, side: /** @type {const} */ ('above') })),
  ];
  const ticks = DISTANCE_TICKS.map((distance) => ({ distance, x: x(distance) }));
  return { observer, axis, ticks, stars, labels };
}

/**
 * Time across the whole run, apparent magnitude up the side with the brighter above.
 * @param {State} state
 * @param {Size} size
 */
export function chartLayout(state, { width, height }) {
  const plot = { left: 40, right: width - 16, top: 12, bottom: height - 22 };
  const { bright, faint } = state.axis;
  const x = (/** @type {number} */ time) => plot.left + (time / RUN) * (plot.right - plot.left);
  const y = (/** @type {number} */ magnitude) =>
    plot.top + ((magnitude - bright) / (faint - bright)) * (plot.bottom - plot.top);
  const xTicks = [];
  for (let days = 0; days * SECONDS_PER_DAY <= RUN; days += DAY_STEP) {
    xTicks.push({ days, x: x(days * SECONDS_PER_DAY) });
  }
  const yTicks = [];
  for (let magnitude = 2 * Math.ceil(bright / 2); magnitude <= faint; magnitude += 2) {
    yTicks.push({ magnitude, y: y(magnitude) });
  }
  const curves = NAMES.map((name) =>
    Array.from({ length: SAMPLES + 1 }, (_, i) => {
      const time = (i / SAMPLES) * RUN;
      return { x: x(time), y: y(magnitudeAt(state.stars[name], time)) };
    }),
  );
  const cursor = x(state.time);
  const points = NAMES.map((name) => ({
    name,
    x: cursor,
    y: y(state.stars[name].apparentNow),
    radius: POINT_RADIUS,
  }));
  /** @type {Label[]} */
  const labels = points.map((point, i) => ({ ...point, side: i === 0 ? 'above' : 'below' }));
  return { plot, x, y, xTicks, yTicks, curves, points, cursor, labels };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number, radius: number }} at
 * @param {string | CanvasGradient} colour
 */
function disc(ctx, { x, y, radius }, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TURN);
  ctx.fill();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number }[]} points
 * @param {string} colour
 * @param {number} [width]
 */
function line(ctx, points, colour, width = 1) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach((point, i) =>
    i === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y),
  );
  ctx.stroke();
}

/**
 * Two unresolved stars: one shape of fixed size, whose opacity is the drawn brightness.
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 */
export function drawSky(ctx, state, size) {
  ctx.clearRect(0, 0, size.width, size.height);
  for (const star of skyLayout(size).stars) {
    const glow = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, star.radius);
    glow.addColorStop(0, 'rgba(255, 255, 255, 1)');
    glow.addColorStop(0.35, 'rgba(255, 255, 255, 0.95)');
    glow.addColorStop(0.6, 'rgba(255, 255, 255, 0.35)');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.globalAlpha = state.stars[/** @type {'a' | 'b'} */ (star.name)].level;
    disc(ctx, star, glow);
  }
  ctx.globalAlpha = 1;
}

/** @param {CanvasRenderingContext2D} ctx @param {State} state @param {Size} size */
export function drawDistance(ctx, state, size) {
  ctx.clearRect(0, 0, size.width, size.height);
  const { observer, axis, ticks, stars } = distanceLayout(state, size);
  line(
    ctx,
    [
      { x: axis.from, y: axis.y },
      { x: axis.to, y: axis.y },
    ],
    AXIS,
  );
  for (const tick of ticks) {
    line(
      ctx,
      [
        { x: tick.x, y: axis.y },
        { x: tick.x, y: axis.y + 4 },
      ],
      AXIS,
    );
  }
  // The break between the observer, at no distance, and the start of the logarithmic axis.
  for (const offset of [-14, -8]) {
    line(
      ctx,
      [
        { x: axis.from + offset - 3, y: axis.y + 5 },
        { x: axis.from + offset + 3, y: axis.y - 5 },
      ],
      AXIS,
    );
  }
  for (const star of stars) line(ctx, [observer, star], SIGHT);
  disc(ctx, observer, OBSERVER);
  for (const star of stars) disc(ctx, star, STAR_COLOURS[/** @type {'a' | 'b'} */ (star.name)]);
}

/** @param {CanvasRenderingContext2D} ctx @param {State} state @param {Size} size */
export function drawChart(ctx, state, size) {
  ctx.clearRect(0, 0, size.width, size.height);
  const { plot, xTicks, yTicks, curves, points, cursor } = chartLayout(state, size);
  for (const { x } of xTicks) {
    line(
      ctx,
      [
        { x, y: plot.top },
        { x, y: plot.bottom },
      ],
      GRID,
    );
  }
  for (const { y } of yTicks) {
    line(
      ctx,
      [
        { x: plot.left, y },
        { x: plot.right, y },
      ],
      GRID,
    );
  }
  line(
    ctx,
    [
      { x: plot.left, y: plot.top },
      { x: plot.left, y: plot.bottom },
      { x: plot.right, y: plot.bottom },
    ],
    AXIS,
  );
  NAMES.forEach((name, i) => {
    const colour = STAR_COLOURS[name];
    ctx.setLineDash(i === 0 ? [] : DASH);
    ctx.globalAlpha = DIM;
    line(ctx, curves[i], colour, 1.5);
    ctx.globalAlpha = 1;
    // The part already past: the whole curve again, shown up to the present.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, cursor, size.height);
    ctx.clip();
    line(ctx, curves[i], colour, 2);
    ctx.restore();
  });
  ctx.setLineDash([]);
  line(
    ctx,
    [
      { x: cursor, y: plot.top },
      { x: cursor, y: plot.bottom },
    ],
    CURSOR,
  );
  for (const point of points) disc(ctx, point, STAR_COLOURS[point.name]);
}
