/**
 * The two model views of the Venus scene of SIM-009: seen from above the common plane, the Sun
 * in the middle, or the Earth in Ptolemy's arrangement. Drawing is a pure function of state and
 * size. No text is drawn.
 *
 * Within each view the circles and the positions are to scale with one another; the bodies are
 * enlarged. Directions are the same in both.
 */

import { EARTH_ORBIT, VENUS_ORBIT } from '../physics/circular-models.js';
import { circle, ray, segment, tools } from './models-orbit-scene.js';
import { STYLE, drawSun } from './models-style.js';
import { drawDisc, drawPaths } from './retrograde-style.js';
import { drawStars } from './starfield.js';

/** Half of each view shows this distance from its middle, m. */
export const VENUS_HELIO_HALF_EXTENT = 1.25 * EARTH_ORBIT.radius;
export const VENUS_GEO_HALF_EXTENT = 1.25 * EARTH_ORBIT.radius;
const CENTRE_RADIUS = 2.5;

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {ReturnType<typeof import('../core/models-venus-state.js').computeVenusState>} State */
/** @typedef {import('./fixed-label.js').Anchor & { name: string }} Label */

/**
 * @param {State} state
 * @param {Size} size
 */
export function venusHelioLayout(state, size) {
  const { toScreen, body } = tools(size, VENUS_HELIO_HALF_EXTENT);
  const sun = body('sun', [0, 0]);
  const earth = body('earth', state.helio.earth);
  const planet = body('planet', state.helio.planet);
  /** @type {Label[]} */
  const labels = [
    { name: 'sun', ...sun, side: 'below' },
    { name: 'earth', ...earth, side: 'below' },
    { name: 'venus', ...planet, side: 'above' },
  ];
  return {
    sun,
    earth,
    planet,
    orbits: {
      earth: circle(EARTH_ORBIT.radius).map(toScreen),
      planet: circle(VENUS_ORBIT.radius).map(toScreen),
    },
    sight: ray(earth, planet, size),
    labels,
  };
}

/**
 * @param {State} state
 * @param {Size} size
 */
export function venusGeoLayout(state, size) {
  const { toScreen, body } = tools(size, VENUS_GEO_HALF_EXTENT);
  const { geo } = state;
  const earth = body('earth', [0, 0]);
  const sun = body('sun', geo.sun);
  const planet = body('planet', geo.planet);
  const centre = { ...toScreen(geo.centre), radius: CENTRE_RADIUS };
  const rightmost = toScreen([geo.centre[0] + geo.epicycle, geo.centre[1]]);
  /** @type {Label[]} */
  const labels = [
    { name: 'earth', ...earth, side: 'below' },
    { name: 'sun', ...sun, side: 'above' },
    { name: 'venus', ...planet, side: 'below' },
    // Inside the epicycle, ending at its rightmost point; above the deferent, outside it.
    { name: 'epicycle', ...rightmost, radius: 0, side: 'left' },
    { name: 'deferent', ...toScreen([0, geo.deferent]), radius: 0, side: 'above' },
  ];
  return {
    earth,
    sun,
    planet,
    centre,
    sunCircle: circle(EARTH_ORBIT.radius).map(toScreen),
    deferent: circle(geo.deferent).map(toScreen),
    epicycle: circle(geo.epicycle, geo.centre).map(toScreen),
    sunLine: segment(earth, sun),
    carrier: segment(earth, centre),
    spoke: segment(centre, planet),
    sight: ray(earth, planet, size),
    labels,
  };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {import('./starfield.js').Star[]} stars
 */
export function drawVenusHelioScene(ctx, state, size, stars) {
  const layout = venusHelioLayout(state, size);
  ctx.clearRect(0, 0, size.width, size.height);
  drawStars(ctx, stars);
  drawPaths(ctx, [layout.orbits.earth], STYLE.earthOrbit);
  drawPaths(ctx, [layout.orbits.planet], STYLE.venusOrbit);
  drawPaths(ctx, [[layout.sight.from, layout.sight.to]], STYLE.sight);
  drawSun(ctx, layout.sun);
  drawDisc(ctx, layout.earth, layout.earth.radius, STYLE.earth);
  drawDisc(ctx, layout.planet, layout.planet.radius, STYLE.venus);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {import('./starfield.js').Star[]} stars
 */
export function drawVenusGeoScene(ctx, state, size, stars) {
  const layout = venusGeoLayout(state, size);
  ctx.clearRect(0, 0, size.width, size.height);
  drawStars(ctx, stars);
  drawPaths(ctx, [layout.sunCircle], STYLE.sunCircle);
  drawPaths(ctx, [layout.deferent], STYLE.deferent);
  drawPaths(ctx, [layout.epicycle], STYLE.epicycle);
  const { carrier, spoke, sunLine, sight } = layout;
  drawPaths(ctx, [[sunLine.from, sunLine.to]], STYLE.sunLine);
  drawPaths(
    ctx,
    [
      [carrier.from, carrier.to],
      [spoke.from, spoke.to],
    ],
    STYLE.spoke,
  );
  drawPaths(ctx, [[sight.from, sight.to]], STYLE.sight);
  drawDisc(ctx, layout.centre, layout.centre.radius, STYLE.centre);
  drawSun(ctx, layout.sun);
  drawDisc(ctx, layout.earth, layout.earth.radius, STYLE.earth);
  drawDisc(ctx, layout.planet, layout.planet.radius, STYLE.venus);
}
