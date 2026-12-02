/**
 * Seeded star field: an illustration, with no physical meaning.
 *
 * Positions are independent uniform draws over the field, in logical units. Because every star
 * consumes the same three draws (x, y, brightness) in the same order, the same seed gives the
 * same field in NORMALISED coordinates (x / width, y / height) at any size: a phone, a desktop
 * and a video frame show the same picture.
 *
 * Brightness distribution: brightness = u^4, with u uniform on [0, 1).
 *   P(brightness <= x) = x^(1/4), mean 1/5, median 0.5^4 = 0.0625, P(brightness > 0.8) = 5.4%.
 * Many faint stars, few bright ones. Brightness is in [0, 1).
 *
 * Drawing is a pure function of the stars. It draws no text: labels are a separate DOM layer.
 */

import { createRng } from '../core/rng.js';

/** @typedef {{ x: number, y: number, brightness: number }} Star */

/**
 * @param {{ seed: number, width: number, height: number, count: number }} options
 * @returns {Star[]}
 */
export function generateStars({ seed, width, height, count }) {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`count must be a non-negative integer, got ${count}`);
  }
  for (const [name, value] of Object.entries({ width, height })) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new RangeError(`${name} must be a positive finite number, got ${value}`);
    }
  }
  const rng = createRng(seed);
  /** @type {Star[]} */
  const stars = [];
  for (let i = 0; i < count; i++) {
    const x = rng.float() * width;
    const y = rng.float() * height;
    stars.push({ x, y, brightness: rng.float() ** 4 });
  }
  return stars;
}

/**
 * Draws each star as a filled circle at its logical position. Radius 0.5 to 1.5 and opacity
 * 0.2 to 1 grow with brightness.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Star[]} stars
 */
export function drawStars(ctx, stars) {
  ctx.fillStyle = '#edf3fa';
  for (const { x, y, brightness } of stars) {
    ctx.globalAlpha = 0.2 + 0.8 * brightness;
    ctx.beginPath();
    ctx.arc(x, y, 0.5 + brightness, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
