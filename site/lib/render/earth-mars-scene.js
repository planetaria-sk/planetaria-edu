/**
 * The SIM-001 scene: a top view from the north ecliptic pole, Sun in the centre, the J2000
 * equinox to the right. Drawing is a pure function of state and size. No text is drawn.
 *
 * To scale: both orbits, the positions of the planets and of the signal, and the bright core
 * that is the Sun. Not to scale: the glow around the Sun and the two planets.
 */

import { ASTRONOMICAL_UNIT, SOLAR_RADIUS } from '../physics/constants.js';
import { orbitPoints } from '../physics/planets.js';
import { drawStars } from './starfield.js';

/** Half of the stage shows this distance from the Sun (Mars aphelion is about 1.67 au). */
export const HALF_EXTENT = 1.8 * ASTRONOMICAL_UNIT;

/** Drawn radii as fractions of half the stage, chosen for visibility only. */
const SUN_GLOW = 0.045;
const EARTH = 0.02;
const MARS = 0.017;
const MIN_PLANET = 4; // logical pixels
const ORBIT_SEGMENTS = 360;

const COLOURS = {
  earth: '#69b4ee',
  mars: '#e28d65',
  earthOrbit: '#528bc1',
  marsOrbit: '#ba7856',
  core: '#fff8e1',
  signal: '#8ff0c8',
  leg: 'rgba(143, 240, 200, 0.35)',
};

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {ReturnType<typeof import('../core/earth-mars-state.js').computeState>} State */

/** @param {Size} size */
export function createProjection({ width, height }) {
  const pixelsPerMetre = Math.min(width, height) / 2 / HALF_EXTENT;
  return {
    pixelsPerMetre,
    /** @param {number[]} p Heliocentric ecliptic position, m. */
    toScreen: (p) => ({
      x: width / 2 + p[0] * pixelsPerMetre,
      y: height / 2 - p[1] * pixelsPerMetre,
    }),
  };
}

/**
 * True when the segment, seen from above, passes through the drawn glow of the Sun.
 * @param {number[]} from
 * @param {number[]} to
 */
export function pathCrossesGlow(from, to) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const along = Math.min(1, Math.max(0, -(from[0] * dx + from[1] * dy) / (dx * dx + dy * dy)));
  return Math.hypot(from[0] + along * dx, from[1] + along * dy) < SUN_GLOW * HALF_EXTENT;
}

/**
 * Where everything sits on a stage of a given size, in logical pixels.
 * @param {State} state
 * @param {Size} size
 */
export function sceneLayout(state, size) {
  const { toScreen, pixelsPerMetre } = createProjection(size);
  const half = Math.min(size.width, size.height) / 2;
  const planet = (/** @type {number[]} */ position, /** @type {number} */ fraction) => ({
    ...toScreen(position),
    radius: Math.max(MIN_PLANET, fraction * half),
  });
  const orbit = (/** @type {'earth' | 'mars'} */ name) =>
    orbitPoints(name, state.time, ORBIT_SEGMENTS).map(toScreen);
  const { signal } = state;
  return {
    sun: {
      ...toScreen([0, 0, 0]),
      coreRadius: SOLAR_RADIUS * pixelsPerMetre,
      glowRadius: SUN_GLOW * half,
    },
    earth: planet(state.positions.earth, EARTH),
    mars: planet(state.positions.mars, MARS),
    orbits: { earth: orbit('earth'), mars: orbit('mars') },
    signal: signal && toScreen(signal.position),
    leg: signal && { from: toScreen(signal.from), to: toScreen(signal.to) },
  };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number }} centre
 * @param {number} radius
 * @param {string | CanvasGradient} fill
 */
function disc(ctx, { x, y }, radius, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fill();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number }[]} points
 * @param {string} colour
 * @param {number} width
 */
function line(ctx, points, colour, width) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const { x, y } of points.slice(1)) ctx.lineTo(x, y);
  ctx.stroke();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {import('./starfield.js').Star[]} stars
 */
export function drawScene(ctx, state, size, stars) {
  const layout = sceneLayout(state, size);
  ctx.clearRect(0, 0, size.width, size.height);
  drawStars(ctx, stars);
  line(ctx, layout.orbits.earth, COLOURS.earthOrbit, 1.5);
  line(ctx, layout.orbits.mars, COLOURS.marsOrbit, 1.5);

  const { sun } = layout;
  const glow = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, sun.glowRadius);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.85)');
  glow.addColorStop(0.45, 'rgba(240, 185, 87, 0.45)');
  glow.addColorStop(1, 'rgba(240, 185, 87, 0)');
  disc(ctx, sun, sun.glowRadius, glow);
  disc(ctx, sun, sun.coreRadius, COLOURS.core);

  disc(ctx, layout.earth, layout.earth.radius, COLOURS.earth);
  disc(ctx, layout.mars, layout.mars.radius, COLOURS.mars);

  if (layout.signal && layout.leg) {
    line(ctx, [layout.leg.from, layout.leg.to], COLOURS.leg, 1);
    disc(
      ctx,
      layout.signal,
      Math.max(3, 0.011 * Math.min(size.width, size.height)),
      COLOURS.signal,
    );
  }
}
