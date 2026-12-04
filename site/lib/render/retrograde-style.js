/** The strokes and colours that both views of SIM-010 share, so that a mark means one thing. */

/** @typedef {{ x: number, y: number }} Point */
/** @typedef {{ colour: string, width: number, dash?: number[] }} Stroke */

const ACCENT = '#e4b66b';

export const STYLE = {
  sun: '#ffe3a3',
  earth: '#69b4ee',
  mars: '#e28d65',
  marker: '#edf3fa',
  earthOrbit: { colour: '#528bc1', width: 1.5 },
  marsOrbit: { colour: '#ba7856', width: 1.5 },
  sight: { colour: 'rgba(237, 243, 250, 0.75)', width: 1.25 },
  keptSight: { colour: 'rgba(237, 243, 250, 0.25)', width: 1 },
  forward: { colour: '#e28d65', width: 1.75 },
  /** The backward motion, in both views: thick and dashed, so that colour is not alone. */
  backward: { colour: ACCENT, width: 4.5, dash: [8, 4] },
  ecliptic: { colour: 'rgba(170, 180, 200, 0.45)', width: 1 },
  tick: { colour: '#aab4c8', width: 1 },
};

/**
 * Strokes one or more polylines in one style.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point[][]} paths
 * @param {Stroke} stroke
 */
export function drawPaths(ctx, paths, { colour, width, dash }) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  for (const [first, ...rest] of paths) {
    if (!first) continue;
    ctx.moveTo(first.x, first.y);
    for (const { x, y } of rest) ctx.lineTo(x, y);
  }
  ctx.stroke();
  if (dash) ctx.setLineDash([]);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point} centre
 * @param {number} radius
 * @param {string | CanvasGradient} fill
 */
export function drawDisc(ctx, { x, y }, radius, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fill();
}

/**
 * A marked instant: a ring for the opposition, a diamond for a stationary point.
 * @param {CanvasRenderingContext2D} ctx
 * @param {'station1' | 'opposition' | 'station2'} kind
 * @param {Point} centre
 * @param {number} radius
 * @param {number} [width] Of its line.
 */
export function drawMarker(ctx, kind, { x, y }, radius, width = 2) {
  ctx.strokeStyle = STYLE.marker;
  ctx.lineWidth = width;
  ctx.beginPath();
  if (kind === 'opposition') ctx.arc(x, y, radius, 0, 2 * Math.PI);
  else {
    ctx.moveTo(x, y - radius);
    ctx.lineTo(x + radius, y);
    ctx.lineTo(x, y + radius);
    ctx.lineTo(x - radius, y);
    ctx.closePath();
  }
  ctx.stroke();
}
