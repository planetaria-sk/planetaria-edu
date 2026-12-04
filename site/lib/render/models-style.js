/**
 * The strokes and bodies of SIM-009. What also stands on the page on the motion of Mars is taken
 * from there, so that a mark means one thing on both.
 */

import { STYLE as SHARED, drawDisc } from './retrograde-style.js';

export const STYLE = {
  ...SHARED,
  sunCircle: { colour: 'rgba(240, 185, 87, 0.6)', width: 1.25 },
  deferent: { colour: '#ba7856', width: 1.5 },
  epicycle: { colour: '#d9a589', width: 1.25 },
  /** The two radii that carry a planet: from the Earth to the centre, and on to the planet. */
  spoke: { colour: 'rgba(217, 165, 137, 0.6)', width: 1 },
  trace: { colour: '#e28d65', width: 1.75 },
  centre: '#d9a589',
  venus: '#e9dcb4',
  venusOrbit: { colour: '#a99a70', width: 1.5 },
  /** The line on which the centre of Venus's epicycle always lies. */
  sunLine: { colour: 'rgba(240, 185, 87, 0.7)', width: 1, dash: [3, 4] },
  /** Behind each disc of the strip of phases. */
  stripGround: 'rgba(8, 15, 28, 1)',
  /** The whole disc of Venus, seen or not. */
  unlit: { colour: 'rgba(233, 220, 180, 0.4)', width: 1 },
  current: { colour: '#e4b66b', width: 2 },
};

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number, radius: number }} sun
 */
export function drawSun(ctx, sun) {
  const glow = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, sun.radius * 2);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.7)');
  glow.addColorStop(1, 'rgba(240, 185, 87, 0)');
  drawDisc(ctx, sun, sun.radius * 2, glow);
  drawDisc(ctx, sun, sun.radius, STYLE.sun);
}
