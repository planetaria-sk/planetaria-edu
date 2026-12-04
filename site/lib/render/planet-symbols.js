/**
 * Illustrative symbols of planets, enormously enlarged against any chart they stand on. Drawn
 * here: no image is used. The bands, the spot and the tilt of the ring are not to any scale.
 */

/** @typedef {{ x: number, y: number }} Point */

const TURN = 2 * Math.PI;

/** Bands of Jupiter: [centre, height] as fractions of the radius, from north to south. */
const BANDS = [
  { at: -0.68, high: 0.14, colour: '#b99a78' },
  { at: -0.33, high: 0.28, colour: '#9a6845' },
  { at: 0.27, high: 0.28, colour: '#9a6845' },
  { at: 0.66, high: 0.14, colour: '#b99a78' },
];
const SPOT = { east: 0.28, south: 0.42, wide: 0.3, high: 0.19, colour: '#c4472f' };

/** The ring of Saturn: semi-axes as fractions of the globe's radius, and its drawn tilt. */
const RING = { wide: 2, high: 2 / 3, tilt: (-20 * Math.PI) / 180, colour: '#cdbb8c' };

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point} centre
 * @param {number} radius
 */
export function drawJupiter(ctx, { x, y }, radius) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TURN);
  ctx.fillStyle = '#e3cba6';
  ctx.fill();
  ctx.clip();
  for (const { at, high, colour } of BANDS) {
    ctx.fillStyle = colour;
    ctx.fillRect(x - radius, y + (at - high / 2) * radius, 2 * radius, high * radius);
  }
  ctx.fillStyle = SPOT.colour;
  ctx.beginPath();
  ctx.ellipse(
    x + SPOT.east * radius,
    y + SPOT.south * radius,
    SPOT.wide * radius,
    SPOT.high * radius,
    0,
    0,
    TURN,
  );
  ctx.fill();
  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point} centre
 * @param {number} radius Of the globe.
 */
export function drawSaturn(ctx, { x, y }, radius) {
  const ring = (/** @type {number} */ from, /** @type {number} */ to) => {
    ctx.strokeStyle = RING.colour;
    ctx.lineWidth = radius / 4;
    ctx.beginPath();
    ctx.ellipse(x, y, RING.wide * radius, RING.high * radius, RING.tilt, from, to);
    ctx.stroke();
  };
  // The far half of the ring, the globe, then the near half in front of it.
  ring(Math.PI, TURN);
  ctx.fillStyle = '#e8d9a8';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TURN);
  ctx.fill();
  ring(0, Math.PI);
}
