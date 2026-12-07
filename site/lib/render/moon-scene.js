/**
 * The drawing of one Moon for the page on angles (SIM-014.6, .7): a disc with the ten seas of the page's
 * schematic set, the lit part bounded by the terminator, the lit side turned to an angle on the
 * picture, and, for a thin crescent, the earthshine on the unlit part. A pure function of its
 * arguments; draws no text.
 */
import { MARIA, terminatorWidth } from '../physics/moon-face.js';

const COLOURS = Object.freeze({
  day: {
    unlit: 'rgba(207, 216, 230, 0.28)',
    shine: '#7f9fc4',
    shineSea: '#7391b6',
    outline: 'rgba(40, 60, 90, 0.35)',
  },
  night: { unlit: '#141c2b', shine: '#3b4763', shineSea: '#2c364e', outline: '#5b6a85' },
  lit: '#f7f8fb',
  litSea: '#b4bbc7',
});

/** @param {CanvasRenderingContext2D} ctx @param {number} r */
function seas(ctx, r) {
  for (const { x, y, rx, ry } of MARIA) {
    ctx.beginPath();
    ctx.ellipse(x * r, y * r, rx * r, ry * r, 0, 0, 2 * Math.PI);
    ctx.fill();
  }
}

/**
 * The lit part, in a frame where the Sun lies to the right: the half disc on the right, bounded on
 * the left by the terminator, an ellipse as wide as the cosine of the angle from the Sun.
 * @param {CanvasRenderingContext2D} ctx @param {number} r @param {number} fromSun
 */
function litPath(ctx, r, fromSun) {
  const width = terminatorWidth(fromSun) * r;
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
  if (Math.abs(width) < 1e-9) ctx.lineTo(0, -r);
  else ctx.ellipse(0, 0, Math.abs(width), r, 0, Math.PI / 2, -Math.PI / 2, width > 0);
  ctx.closePath();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{
 *   x: number, y: number, r: number, fromSun: number, lit: number, face: number,
 *   shine?: boolean, night?: boolean,
 * }} moon The centre and radius in pixels, the angle from the Sun (rad), the angle of the lit
 *   side on the picture and the turn of the face (rad, clockwise on the screen).
 */
export function drawMoon(ctx, { x, y, r, fromSun, lit, face, shine = false, night = false }) {
  const colours = night ? COLOURS.night : COLOURS.day;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, 2 * Math.PI);
  ctx.clip();
  // The unlit disc, with the seas faintly seen by the light of the Earth when asked.
  ctx.fillStyle = shine ? colours.shine : colours.unlit;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  if (shine) {
    ctx.save();
    ctx.rotate(face);
    ctx.fillStyle = colours.shineSea;
    seas(ctx, r);
    ctx.restore();
  }
  // The lit part: its frame has the lit side to the right, the face its own turn.
  ctx.save();
  ctx.rotate(lit);
  litPath(ctx, r, fromSun);
  ctx.clip();
  ctx.fillStyle = COLOURS.lit;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  ctx.rotate(face - lit);
  ctx.fillStyle = COLOURS.litSea;
  seas(ctx, r);
  ctx.restore();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.strokeStyle = colours.outline;
  ctx.lineWidth = 1;
  ctx.stroke();
}
