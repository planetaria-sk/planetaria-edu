/**
 * The two drawings of SIM-005: the star with what crosses it, and the light curve. Each is a pure
 * function of state and size. No text is drawn; the page places words from the layouts.
 *
 * To scale: the star, the planet, the moon, the rings and the moon's distance beside the planet,
 * all to one scale. The star is a disc of one brightness, as the model takes it. The depth axis
 * of the curve is the one of the state: logarithmic and common to all options, or linear in the
 * enlarged view.
 */

import { systemById } from '../physics/transit-systems.js';
import { ENLARGED_TOP, depthLevel } from '../core/transit-state.js';

/** The picture of the star reaches this far from the star's middle, radii of the star. */
export const STAR_VIEW = Object.freeze({ halfWidth: 2.15, halfHeight: 1.12 });

export const COLOURS = Object.freeze({
  sky: '#080f1c',
  star: '#ffd27a',
  planet: '#05080f',
  edge: '#aab4c8',
  ringOnStar: '#2a1d08',
  ringOffStar: '#d8c7a0',
  locator: '#2f6fd0',
  grid: 'rgba(170, 180, 200, 0.22)',
  curve: 'rgba(170, 180, 200, 0.75)',
  travelled: '#e4b66b',
  now: 'rgba(237, 243, 250, 0.45)',
  marker: '#ffffff',
  dots: '#7be0a8',
  means: '#f4ffee',
  /** The contacts with the star's edge: planet, rings, moon. Three shapes as well as three colours. */
  marks: { planet: '#ff8a65', ring: '#c9a7ff', moon: '#6fb7ff' },
});

/** Under this radius, px, a planet or a moon gets a ring that shows where it is. */
const SMALL = 6;
/** The radius of that ring: round the planet, and round the moon. */
const LOCATOR = Object.freeze({ planet: 10, moon: 7 });
/** The room round the plot of the curve, px. */
const MARGIN = Object.freeze({ left: 66, right: 14, top: 8, bottom: 42 });
/** The level of no dip lies this far under the top of the plot. */
const HEAD = 14;
const COMMON_TICKS = Object.freeze([0, 1e-3, 5e-3, 1e-2]);
/** The room kept at the top and the bottom of the plot with the fitted axis, px. */
const FIT_GAP = 4;
/** The radius of a dot of a simulated measurement, px. */
const DOT = 2;
const ENLARGED_TICKS = Object.freeze([0, 25e-6, 50e-6, 75e-6, 100e-6]);
const TURN = 2 * Math.PI;
const HOUR = 3600;
/** Where on the star's edge its name is tied: up and to the left, away from the path. */
const DIAGONAL = Math.SQRT1_2;

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {ReturnType<typeof import('../core/transit-state.js').computeState>} State */
/** @typedef {import('./labels.js').Anchor & { name: string }} Label */
/** @typedef {{ x: number, y: number }} Point */
/** @typedef {Point & { r: number, locator: number }} Body */

/** @param {State} state @param {Size} size */
export function starLayout(state, { width, height }) {
  const scale = Math.min(width / (2 * STAR_VIEW.halfWidth), height / (2 * STAR_VIEW.halfHeight));
  const perMetre = scale / state.starRadius;
  const star = { x: width / 2, y: height / 2, r: scale };
  /** @param {{ x: number, y: number, radius: number }} disc @param {number} ring @returns {Body} */
  const body = (disc, ring) => {
    const r = disc.radius * perMetre;
    return {
      x: star.x + disc.x * perMetre,
      y: star.y - disc.y * perMetre,
      r,
      locator: r < SMALL ? ring : 0,
    };
  };
  const planet = body(state.scene.discs[0], LOCATOR.planet);
  const second = state.scene.discs[1];
  const moon = second ? body(second, LOCATOR.moon) : undefined;
  const ring = state.scene.ring && {
    squeeze: Math.sin(state.scene.ring.tilt),
    bands: state.scene.ring.bands.map((b) => ({
      inner: b.inner * perMetre,
      outer: b.outer * perMetre,
      opacity: b.opacity,
    })),
  };
  // The name of the planet keeps clear of its rings, also while they are taken off.
  const system = systemById(state.system);
  const ringHalf = system.ring
    ? Math.max(...system.ring.bands.map((b) => b.outer)) * Math.sin(system.ring.tilt) * perMetre
    : 0;

  /** @type {Label[]} */
  const labels = [
    {
      name: 'star',
      x: star.x - star.r * DIAGONAL,
      y: star.y - star.r * DIAGONAL,
      radius: 0,
      side: 'aboveEnd',
    },
    {
      name: 'planet',
      x: planet.x,
      y: planet.y,
      radius: Math.max(planet.r, planet.locator, ringHalf),
      side: 'below',
    },
  ];
  if (moon) {
    labels.push({
      name: 'moon',
      x: moon.x,
      y: moon.y,
      radius: Math.max(moon.r, moon.locator),
      side: 'above',
    });
  }
  return { star, planet, moon, ring, labels };
}

/** @param {CanvasRenderingContext2D} ctx @param {Point & { r: number }} at */
function circle(ctx, { x, y, r }) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TURN);
}

/**
 * The bands of the rings in one colour, each as opaque as the model takes it to be.
 * @param {CanvasRenderingContext2D} ctx
 * @param {NonNullable<ReturnType<typeof starLayout>['ring']>} ring
 * @param {Point} at
 * @param {string} colour
 */
function bands(ctx, ring, { x, y }, colour) {
  ctx.fillStyle = colour;
  for (const band of ring.bands) {
    ctx.globalAlpha = band.opacity;
    ctx.beginPath();
    ctx.ellipse(x, y, band.outer, band.outer * ring.squeeze, 0, 0, TURN);
    ctx.ellipse(x, y, band.inner, band.inner * ring.squeeze, 0, 0, TURN, true);
    ctx.fill('evenodd');
  }
  ctx.globalAlpha = 1;
}

/**
 * A planet or moon: a dark disc, with an edge where it stands against the dark sky.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Body} body
 * @param {Point & { r: number }} star
 * @param {Size} size
 */
function darkBody(ctx, body, star, { width, height }) {
  ctx.fillStyle = COLOURS.planet;
  circle(ctx, body);
  ctx.fill();
  if (body.r > 2) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.arc(star.x, star.y, star.r, 0, TURN);
    ctx.clip('evenodd');
    ctx.strokeStyle = COLOURS.edge;
    ctx.lineWidth = 1;
    circle(ctx, body);
    ctx.stroke();
    ctx.restore();
  }
  if (body.locator) {
    ctx.strokeStyle = COLOURS.locator;
    ctx.lineWidth = 1;
    circle(ctx, { ...body, r: body.locator });
    ctx.stroke();
  }
}

/** @param {CanvasRenderingContext2D} ctx @param {State} state @param {Size} size */
export function drawStar(ctx, state, size) {
  const { star, planet, moon, ring } = starLayout(state, size);
  ctx.fillStyle = COLOURS.sky;
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.fillStyle = COLOURS.star;
  circle(ctx, star);
  ctx.fill();
  if (ring) {
    // Over the star a band darkens it; against the sky it is seen as a pale band.
    ctx.save();
    circle(ctx, star);
    ctx.clip();
    bands(ctx, ring, planet, COLOURS.ringOnStar);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, size.width, size.height);
    ctx.arc(star.x, star.y, star.r, 0, TURN);
    ctx.clip('evenodd');
    bands(ctx, ring, planet, COLOURS.ringOffStar);
    ctx.restore();
  }
  darkBody(ctx, planet, star, size);
  if (moon) darkBody(ctx, moon, star, size);
}

/** @param {State} state @param {Size} size */
export function curveLayout(state, { width, height }) {
  const plot = {
    left: MARGIN.left,
    right: width - MARGIN.right,
    top: MARGIN.top,
    bottom: height - MARGIN.bottom,
  };
  // With the simulated measurements the depth axis is linear and fitted to the option and the
  // telescope, the same each side of the level of no dip, which lies in the middle of the plot.
  const fitted = state.fitted;
  const half = (plot.bottom - plot.top - 2 * FIT_GAP) / 2;
  const flat = fitted ? (plot.top + plot.bottom) / 2 : plot.top + HEAD;
  const scale = plot.bottom - (plot.top + HEAD);
  const { from, to } = state.axis;
  /** @param {number} hours */
  const x = (hours) => plot.left + ((hours - from) / (to - from)) * (plot.right - plot.left);
  /** @param {number} depth */
  const level = (depth) => (state.enlarged ? depth / ENLARGED_TOP : depthLevel(depth));
  /** @param {number} depth */
  const y = (depth) =>
    fitted ? flat + (depth / fitted.half) * half : flat + Math.min(level(depth), 1) * scale;
  const ticks = {
    x: state.axis.ticks.map((value) => ({ value, x: x(value) })),
    digits: state.axis.digits,
    y: (fitted ? fitted.ticks : state.enlarged ? ENLARGED_TICKS : COMMON_TICKS).map((value) => ({
      value,
      y: y(value),
    })),
  };
  const { times, depths } = state.curve;
  const points = times.map((time, i) => ({ time, x: x(time / HOUR), y: y(depths[i]) }));
  const marker = { x: x(state.time / HOUR), y: y(state.depth) };
  const marks = state.marks.map(({ kind, edge, time, depth }) => ({
    kind,
    edge,
    x: x(time / HOUR),
    y: y(depth),
  }));
  // The dots and the hourly means: the axis holds every one of them, so none lies outside.
  const dots = state.dots.map((dot) => ({ x: x(dot.time / HOUR), y: y(dot.value) }));
  const means = state.means.map((mean) => ({
    x0: x(mean.from / HOUR),
    x1: x(mean.to / HOUR),
    y: y(mean.value),
  }));
  return { plot, x, ticks, points, marker, marks, dots, means };
}

/** The half-size of the glyph of a contact, px. */
const MARK = 4.5;

/**
 * The glyph of a contact: a circle for the planet, a diamond for the rings, a square for the moon,
 * in the colour of the kind, with a dark edge so that it shows on the curve.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ kind: 'planet' | 'ring' | 'moon', x: number, y: number }} mark
 */
function drawMark(ctx, { kind, x, y }) {
  ctx.beginPath();
  if (kind === 'planet') ctx.arc(x, y, MARK, 0, TURN);
  else if (kind === 'ring') {
    const k = MARK * 1.35;
    ctx.moveTo(x, y - k);
    ctx.lineTo(x + k, y);
    ctx.lineTo(x, y + k);
    ctx.lineTo(x - k, y);
    ctx.closePath();
  } else ctx.rect(x - MARK * 0.9, y - MARK * 0.9, MARK * 1.8, MARK * 1.8);
  ctx.fillStyle = COLOURS.marks[kind];
  ctx.fill();
  ctx.strokeStyle = COLOURS.sky;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/** @param {CanvasRenderingContext2D} ctx @param {Point[]} points */
function line(ctx, points) {
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
}

/** @param {CanvasRenderingContext2D} ctx @param {State} state @param {Size} size */
export function drawCurve(ctx, state, size) {
  const { plot, ticks, points, marker, marks, dots, means } = curveLayout(state, size);
  ctx.fillStyle = COLOURS.sky;
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.strokeStyle = COLOURS.grid;
  ctx.lineWidth = 1;
  for (const { y } of ticks.y)
    line(ctx, [
      { x: plot.left, y },
      { x: plot.right, y },
    ]);
  for (const { x } of ticks.x)
    line(ctx, [
      { x, y: plot.top },
      { x, y: plot.bottom },
    ]);
  ctx.strokeStyle = COLOURS.now;
  line(ctx, [
    { x: marker.x, y: plot.top },
    { x: marker.x, y: plot.bottom },
  ]);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = COLOURS.curve;
  ctx.lineWidth = 1.5;
  line(ctx, points);
  const travelled = points.filter((p) => p.time <= state.time);
  ctx.strokeStyle = COLOURS.travelled;
  ctx.lineWidth = 2.5;
  line(ctx, [...travelled, marker]);
  if (dots.length) ctx.fillStyle = COLOURS.dots;
  for (const dot of dots) {
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, DOT, 0, TURN);
    ctx.fill();
  }
  // The mean of each hour: a thicker bar across that hour.
  if (means.length) {
    ctx.strokeStyle = COLOURS.means;
    ctx.lineWidth = 3;
    for (const bar of means) {
      line(ctx, [
        { x: bar.x0, y: bar.y },
        { x: bar.x1, y: bar.y },
      ]);
    }
  }
  for (const mark of marks) drawMark(ctx, mark);
  ctx.fillStyle = COLOURS.marker;
  circle(ctx, { ...marker, r: 4.5 });
  ctx.fill();
}
