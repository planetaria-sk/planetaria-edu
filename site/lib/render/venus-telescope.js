/**
 * The disc of Venus as a model has it seen in a telescope, and the strip of its phases over one
 * cycle (SIM-009). North is up and east is left; the lit side faces the Sun. The discs of the
 * telescope view have one scale for both models and are drawn far larger than Venus appears;
 * those of the strip all have one size and show the phase alone. Drawing is a pure function of
 * state, size and model. No text is drawn.
 */

import { STYLE } from './models-style.js';
import { drawDisc } from './retrograde-style.js';

/** The largest disc of the telescope view, as a share of the smaller side of the view. */
const LARGEST = 0.42;
/** A disc of the strip, as shares of the width of its cell and of the height of the strip. */
const IN_CELL = { width: 0.36, height: 0.32 };
const RING = 1.35;
const STEPS = 64;

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {{ x: number, y: number }} Point */
/** @typedef {ReturnType<typeof import('../core/models-venus-state.js').computeVenusState>} State */
/** @typedef {'helio' | 'geo'} Model */
/** @typedef {{ x: number, y: number, radius: number, lit: number, side: 1 | -1 }} Disc */

/**
 * The outline of the lit part of a disc: down the limb on the lit side and back along the edge
 * of the day, which seen from outside is half an ellipse.
 * @param {Point} centre
 * @param {number} radius
 * @param {number} lit The lit fraction of the disc.
 * @param {1 | -1} side Where the Sun is: 1 to the right, -1 to the left.
 * @returns {Point[]}
 */
export function discOutline({ x, y }, radius, lit, side) {
  const half = (/** @type {number} */ across) =>
    Array.from({ length: STEPS + 1 }, (_, i) => {
      const angle = (i / STEPS - 0.5) * Math.PI;
      return { x: x + across * radius * Math.cos(angle), y: y + radius * Math.sin(angle) };
    });
  return [...half(side), ...half(side * (1 - 2 * lit)).reverse()];
}

/** @param {boolean} east Venus stands east of the Sun, so the Sun is to the west, right. */
const sunSide = (east) => /** @type {1 | -1} */ (east ? 1 : -1);

/**
 * @param {State} state
 * @param {Size} size
 * @param {Model} model
 * @returns {Disc}
 */
export function telescopeLayout(state, { width, height }, model) {
  const { lit, size, east } = state.models[model];
  return {
    x: width / 2,
    y: height / 2,
    radius: LARGEST * Math.min(width, height) * size,
    lit,
    side: sunSide(east),
  };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Disc} disc
 */
function drawPhase(ctx, disc) {
  ctx.strokeStyle = STYLE.unlit.colour;
  ctx.lineWidth = STYLE.unlit.width;
  ctx.beginPath();
  ctx.arc(disc.x, disc.y, disc.radius, 0, 2 * Math.PI);
  ctx.stroke();
  const [first, ...rest] = discOutline(disc, disc.radius, disc.lit, disc.side);
  ctx.fillStyle = STYLE.venus;
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  for (const { x, y } of rest) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {Model} model
 */
export function drawTelescope(ctx, state, size, model) {
  ctx.clearRect(0, 0, size.width, size.height);
  drawPhase(ctx, telescopeLayout(state, size, model));
}

/**
 * @param {State} state
 * @param {Size} size
 * @param {Model} model
 */
export function stripLayout(state, { width, height }, model) {
  const strip = state.strip[model];
  const cell = width / strip.length;
  const radius = Math.min(IN_CELL.width * cell, IN_CELL.height * height);
  return {
    discs: strip.map((disc, i) => ({
      x: (i + 0.5) * cell,
      y: height / 2,
      radius,
      lit: disc.lit,
      side: sunSide(disc.east),
      current: i === state.nearest,
    })),
  };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {Model} model
 */
export function drawStrip(ctx, state, size, model) {
  ctx.clearRect(0, 0, size.width, size.height);
  for (const disc of stripLayout(state, size, model).discs) {
    drawDisc(ctx, disc, disc.radius, STYLE.stripGround);
    drawPhase(ctx, disc);
    if (disc.current) {
      ctx.strokeStyle = STYLE.current.colour;
      ctx.lineWidth = STYLE.current.width;
      ctx.beginPath();
      ctx.arc(disc.x, disc.y, RING * disc.radius, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
}
