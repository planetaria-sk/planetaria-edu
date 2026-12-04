/**
 * The view from above of SIM-010: seen from the north ecliptic pole, the Sun in the centre, the
 * J2000 equinox to the right. Drawing is a pure function of state and size. No text is drawn.
 *
 * To scale: both orbits and the positions of the planets. Not to scale: the Sun and the planets.
 */

import { ASTRONOMICAL_UNIT } from '../physics/constants.js';
import { orbitPoints } from '../physics/planets.js';
import { drawDisc, drawMarker, drawPaths, STYLE } from './retrograde-style.js';
import { drawStars } from './starfield.js';

/** Half of the stage shows this distance from the Sun: room for the labels beyond Mars. */
export const HALF_EXTENT = 2 * ASTRONOMICAL_UNIT;

/** Drawn radii as fractions of half the stage, and their least values, logical pixels. */
const BODIES = {
  sun: { fraction: 0.04, least: 6 },
  earth: { fraction: 0.022, least: 4 },
  mars: { fraction: 0.019, least: 4 },
};
const MARKER = 5;
const ORBIT_SEGMENTS = 360;

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {{ x: number, y: number }} Point */
/** @typedef {ReturnType<typeof import('../core/retrograde-state.js').computeState>} State */

/** @param {Size} size */
export function createProjection({ width, height }) {
  const pixelsPerMetre = Math.min(width, height) / 2 / HALF_EXTENT;
  return {
    /** @param {number[]} p Heliocentric ecliptic position, m. @returns {Point} */
    toScreen: (p) => ({
      x: width / 2 + p[0] * pixelsPerMetre,
      y: height / 2 - p[1] * pixelsPerMetre,
    }),
  };
}

/**
 * The line of sight: from the observer through a target to the edge of the stage.
 * @param {Point} from A point inside the stage.
 * @param {Point} through
 * @param {Size} size
 */
function ray(from, through, { width, height }) {
  const dx = through.x - from.x;
  const dy = through.y - from.y;
  const reach = (/** @type {number} */ at, /** @type {number} */ d, /** @type {number} */ end) =>
    d === 0 ? Infinity : ((d > 0 ? end : 0) - at) / d;
  const t = Math.min(reach(from.x, dx, width), reach(from.y, dy, height));
  return { from, to: { x: from.x + t * dx, y: from.y + t * dy } };
}

/**
 * Where everything sits on a stage of a given size, in logical pixels.
 * @param {State} state
 * @param {Size} size
 */
export function topLayout(state, size) {
  const { toScreen } = createProjection(size);
  const half = Math.min(size.width, size.height) / 2;
  const body = (/** @type {keyof typeof BODIES} */ name, /** @type {number[]} */ position) => ({
    ...toScreen(position),
    radius: Math.max(BODIES[name].least, BODIES[name].fraction * half),
  });
  const sun = body('sun', [0, 0, 0]);
  const earth = body('earth', state.positions.earth);
  const mars = body('mars', state.positions.mars);
  const sightOf = (/** @type {number[]} */ from, /** @type {number[]} */ through) =>
    ray(toScreen(from), toScreen(through), size);
  const orbit = (/** @type {'earth' | 'mars'} */ name) =>
    orbitPoints(name, state.time, ORBIT_SEGMENTS).map(toScreen);
  const arc = (/** @type {'earth' | 'mars'} */ name) =>
    (state.backward?.track ?? []).map((sample) => toScreen(sample[name]));

  return {
    sun,
    earth,
    mars,
    orbits: { earth: orbit('earth'), mars: orbit('mars') },
    sight: sightOf(state.positions.earth, state.positions.mars),
    kept: state.sightLines.map((line) => sightOf(line.earth, line.mars)),
    arcs: state.backward ? { earth: arc('earth'), mars: arc('mars') } : null,
    markers: state.markers.map((marker) => ({
      kind: marker.kind,
      earth: toScreen(marker.earth),
      mars: toScreen(marker.mars),
    })),
    labels: [
      { name: 'sun', ...sun, side: /** @type {const} */ ('below') },
      { name: 'earth', ...earth, side: /** @type {const} */ ('below') },
      { name: 'mars', ...mars, side: /** @type {const} */ ('above') },
    ],
  };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {import('./starfield.js').Star[]} stars
 */
export function drawTopScene(ctx, state, size, stars) {
  const layout = topLayout(state, size);
  ctx.clearRect(0, 0, size.width, size.height);
  drawStars(ctx, stars);
  drawPaths(ctx, [layout.orbits.earth], STYLE.earthOrbit);
  drawPaths(ctx, [layout.orbits.mars], STYLE.marsOrbit);
  const kept = layout.kept.map(({ from, to }) => [from, to]);
  drawPaths(ctx, kept, STYLE.keptSight);
  if (layout.arcs) drawPaths(ctx, [layout.arcs.earth, layout.arcs.mars], STYLE.backward);
  drawPaths(ctx, [[layout.sight.from, layout.sight.to]], STYLE.sight);

  for (const { kind, earth, mars } of layout.markers) {
    drawMarker(ctx, kind, earth, MARKER);
    drawMarker(ctx, kind, mars, MARKER);
  }

  const { sun } = layout;
  const glow = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, sun.radius * 2);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.7)');
  glow.addColorStop(1, 'rgba(240, 185, 87, 0)');
  drawDisc(ctx, sun, sun.radius * 2, glow);
  drawDisc(ctx, sun, sun.radius, STYLE.sun);
  drawDisc(ctx, layout.earth, layout.earth.radius, STYLE.earth);
  drawDisc(ctx, layout.mars, layout.mars.radius, STYLE.mars);
}
