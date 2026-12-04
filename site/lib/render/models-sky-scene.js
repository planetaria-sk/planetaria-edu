/**
 * The sky of one model of SIM-009, first scene, in two parts on one axis of direction, which
 * grows to the left as on the sky. Above, a band of sky: Mars where that model has it seen from
 * the Earth. Below, a chart of the same direction against time, which runs upwards: in the model
 * Mars does not leave one line on the sky, so that its trail would otherwise cover itself. Height
 * in the chart means time, not a place on the sky. Each model has a view of its own, drawn from
 * its own positions. Drawing is a pure function of state, size and model. No text is drawn.
 */

import { MARS_WINDOW_DAYS } from '../core/models-state.js';
import { SECONDS_PER_DAY } from '../physics/constants.js';
import { STYLE } from './models-style.js';
import { drawDisc, drawMarker, drawPaths } from './retrograde-style.js';
import { drawStars } from './starfield.js';

const RAD = Math.PI / 180;
const WIDE = 110;
const SPAN = MARS_WINDOW_DAYS * SECONDS_PER_DAY;
/** What the view shows: directions either side of that at the opposition, and the window. */
export const SKY_FIELD = Object.freeze({ direction: WIDE * RAD, time: SPAN });
const BAND = 0.3;
/** The room of the numbers of the time axis, left of the axis of direction, logical pixels. */
export const SKY_GUTTER = 44;
/** The room of the chart under the band, and above the words and numbers of its axis. */
const MARGIN = { top: 26, bottom: 44 };
const TICK_STEP = { direction: 15, days: 50, daysWhereLow: 100 };
/** The farthest number of the direction either side of the opposition, degrees. */
const LAST_DIRECTION = 30;
/** A chart lower than this numbers its time less often, logical pixels. */
const LOW = 90;
const TICK_LENGTH = 6;
const MARS = 5.5;
const MARKER = 6;
/** Views narrower than this draw their symbols smaller. */
const NARROW = 400;
const NARROW_SCALE = 0.75;
/**
 * Where the label of a marked instant stands in the chart. That of the opposition ends over its
 * ring, so that on a narrow chart it stays clear of the second stationary point, up and right.
 */
const MARKER_SIDE = /** @type {const} */ ({
  station1: 'left',
  opposition: 'aboveEnd',
  station2: 'right',
});

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {{ x: number, y: number, offset: number }} PathPoint */
/** @typedef {ReturnType<typeof import('../core/models-state.js').computeState>} State */
/** @typedef {import('./fixed-label.js').Anchor & { name: string }} Label */
/** @typedef {'helio' | 'geo'} Model Whose positions a view is drawn from. */

/** @param {Size} size @returns {number} The height of the band of sky, logical pixels. */
export function bandHeight({ height }) {
  return BAND * height;
}

/**
 * Where everything sits on a view of a given size, in logical pixels.
 * @param {State} state
 * @param {Size} size
 * @param {Model} model
 */
export function skyLayout(state, size, model) {
  const band = bandHeight(size);
  const chart = { top: band + MARGIN.top, bottom: size.height - MARGIN.bottom };
  const across = (/** @type {number} */ direction) =>
    (size.width + SKY_GUTTER) / 2 - (direction / SKY_FIELD.direction) * (size.width - SKY_GUTTER);
  const up = (/** @type {number} */ offset) =>
    chart.bottom - (offset / SPAN) * (chart.bottom - chart.top);
  const scale = size.width < NARROW ? NARROW_SCALE : 1;
  const row = band / 2;

  const { first, second } = state.interval;
  /** @param {(sample: State['track'][number]) => number} height */
  const trailAt = (height) => {
    const point = (/** @type {State['track'][number]} */ s) => ({
      x: across(s.directions[model]),
      y: height(s),
      offset: s.offset,
    });
    const forward = [state.track.filter((s) => s.offset <= first).map(point)];
    if (state.offset > second) {
      forward.push(state.track.filter((s) => s.offset >= second).map(point));
    }
    return { forward, backward: (state.backward?.track ?? []).map(point) };
  };

  const planet = { x: across(state.directions[model]), y: row, radius: MARS * scale };
  const point = { x: planet.x, y: up(state.offset), radius: MARS * scale };
  const markers = state.markers.map((marker) => ({
    kind: marker.kind,
    x: across(marker.directions[model]),
    y: up(marker.offset),
    radius: MARKER * scale,
    band: { x: across(marker.directions[model]), y: row },
  }));
  /** @type {Label[]} */
  const labels = [
    { name: 'mars', ...planet, side: 'above' },
    ...markers.map(({ kind, x, y, radius }) => ({
      name: kind,
      x,
      // A label ending over a mark has no radius of its own to keep clear of.
      ...(MARKER_SIDE[kind] === 'aboveEnd' ? { y: y - radius, radius: 0 } : { y, radius }),
      side: MARKER_SIDE[kind],
    })),
  ];

  const values = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ by) =>
    Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);
  const days = chart.bottom - chart.top < LOW ? TICK_STEP.daysWhereLow : TICK_STEP.days;
  const ticks = {
    direction: values(-LAST_DIRECTION, LAST_DIRECTION, TICK_STEP.direction).map((value) => ({
      value,
      x: across(value * RAD),
    })),
    days: values(0, MARS_WINDOW_DAYS, days).map((value) => ({
      value,
      y: up(value * SECONDS_PER_DAY),
    })),
  };
  return {
    chart,
    planet,
    point,
    band: trailAt(() => row),
    trail: trailAt((s) => up(s.offset)),
    markers,
    labels,
    ticks,
    scale,
  };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {import('./starfield.js').Star[]} stars Of the band alone.
 * @param {Model} model
 */
export function drawSkyScene(ctx, state, size, stars, model) {
  const layout = skyLayout(state, size, model);
  const { chart, ticks, band, trail } = layout;
  ctx.clearRect(0, 0, size.width, size.height);
  drawStars(ctx, stars);
  const edge = bandHeight(size);
  drawPaths(
    ctx,
    [
      [
        { x: 0, y: edge },
        { x: size.width, y: edge },
      ],
      [
        { x: 0, y: chart.bottom },
        { x: size.width, y: chart.bottom },
      ],
    ],
    STYLE.ecliptic,
  );
  drawPaths(
    ctx,
    [
      ...ticks.direction.map(({ x }) => [
        { x, y: chart.bottom },
        { x, y: chart.bottom + TICK_LENGTH },
      ]),
      ...ticks.days.map(({ y }) => [
        { x: 0, y },
        { x: TICK_LENGTH, y },
      ]),
    ],
    STYLE.tick,
  );
  drawPaths(ctx, [...band.forward, ...trail.forward], STYLE.forward);
  if (trail.backward.length > 1) {
    drawPaths(ctx, [band.backward, trail.backward], STYLE.backward);
  }
  for (const marker of layout.markers) {
    drawMarker(ctx, marker.kind, marker.band, marker.radius);
    drawMarker(ctx, marker.kind, marker, marker.radius);
  }
  drawDisc(ctx, layout.planet, layout.planet.radius, STYLE.mars);
  drawDisc(ctx, layout.point, layout.point.radius, STYLE.mars);
}
