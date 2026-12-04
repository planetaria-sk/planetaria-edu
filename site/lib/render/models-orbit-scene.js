/**
 * The two model views of SIM-009, first scene: seen from above the common plane, the Sun or the
 * Earth in the middle. Drawing is a pure function of state and size. No text is drawn.
 *
 * Within each view the circles and the positions are to scale with one another; the bodies are
 * enlarged. The two views have scales of their own. Directions are the same in both.
 */

import { EARTH_ORBIT, MARS_ORBIT, circularPosition } from '../physics/circular-models.js';
import { STYLE, drawSun } from './models-style.js';
import { drawDisc, drawMarker, drawPaths } from './retrograde-style.js';
import { drawStars } from './starfield.js';

/** Half of the view with the Sun in the middle shows this distance from the Sun, m. */
export const HELIO_HALF_EXTENT = 1.25 * MARS_ORBIT.radius;
/** Half of the view with the Earth in the middle: the farthest reach of Mars, with room for the
    label under the epicycle on the smallest view, m. */
export const GEO_HALF_EXTENT = 1.2 * (MARS_ORBIT.radius + EARTH_ORBIT.radius);

/** Drawn radii as fractions of half the view, and their least values, logical pixels. */
const BODIES = {
  sun: { fraction: 0.04, least: 6 },
  earth: { fraction: 0.024, least: 4.5 },
  planet: { fraction: 0.022, least: 4 },
};
const CENTRE_RADIUS = 2.5;
const MARKER = 5;
/** About the Earth the loop is small and its three marks lie close: they are smaller there. */
const GEO_MARKER = { radius: 3, width: 1.25 };
const SEGMENTS = 360;

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {{ x: number, y: number }} Point */
/** @typedef {ReturnType<typeof import('../core/models-state.js').computeState>} State */
/** @typedef {import('./fixed-label.js').Anchor & { name: string }} Label */

/**
 * @param {number} halfExtent The distance that half the view shows, m.
 * @param {Size} size
 */
export function createProjection(halfExtent, { width, height }) {
  const pixelsPerMetre = Math.min(width, height) / 2 / halfExtent;
  return {
    /** @param {number[]} p In the common plane, m. @returns {Point} */
    toScreen: (p) => ({
      x: width / 2 + p[0] * pixelsPerMetre,
      y: height / 2 - p[1] * pixelsPerMetre,
    }),
  };
}

/**
 * The line of sight: from the observer through a target to the edge of the view.
 * @param {Point} from A point inside the view.
 * @param {Point} through
 * @param {Size} size
 */
export function ray(from, through, { width, height }) {
  const dx = through.x - from.x;
  const dy = through.y - from.y;
  const reach = (/** @type {number} */ at, /** @type {number} */ d, /** @type {number} */ end) =>
    d === 0 ? Infinity : ((d > 0 ? end : 0) - at) / d;
  const t = Math.min(reach(from.x, dx, width), reach(from.y, dy, height));
  return { from: { x: from.x, y: from.y }, to: { x: from.x + t * dx, y: from.y + t * dy } };
}

/** @param {Point} a @param {Point} b The straight line between two points of a layout. */
export const segment = (a, b) => ({ from: { x: a.x, y: a.y }, to: { x: b.x, y: b.y } });

/**
 * @param {number} radius m
 * @param {number[]} middle m
 * @returns {number[][]} A closed circle.
 */
export function circle(radius, middle = [0, 0]) {
  return Array.from({ length: SEGMENTS + 1 }, (_, i) => {
    const [x, y] = circularPosition({ radius, period: SEGMENTS }, i);
    return [middle[0] + x, middle[1] + y];
  });
}

/**
 * @param {Size} size
 * @param {number} halfExtent
 */
export function tools(size, halfExtent) {
  const { toScreen } = createProjection(halfExtent, size);
  const half = Math.min(size.width, size.height) / 2;
  return {
    toScreen,
    body: (/** @type {keyof typeof BODIES} */ kind, /** @type {number[]} */ position) => ({
      ...toScreen(position),
      radius: Math.max(BODIES[kind].least, BODIES[kind].fraction * half),
    }),
  };
}

/**
 * The view with the Sun in the middle.
 * @param {State} state
 * @param {Size} size
 */
export function helioLayout(state, size) {
  const { toScreen, body } = tools(size, HELIO_HALF_EXTENT);
  const sun = body('sun', [0, 0]);
  const earth = body('earth', state.helio.earth);
  const planet = body('planet', state.helio.planet);
  const arc = (/** @type {'earth' | 'planet'} */ name) =>
    (state.backward?.track ?? []).map((sample) => toScreen(sample.helio[name]));
  /** @type {Label[]} */
  const labels = [
    { name: 'sun', ...sun, side: 'below' },
    { name: 'earth', ...earth, side: 'below' },
    { name: 'mars', ...planet, side: 'above' },
  ];
  return {
    sun,
    earth,
    planet,
    orbits: {
      earth: circle(EARTH_ORBIT.radius).map(toScreen),
      planet: circle(MARS_ORBIT.radius).map(toScreen),
    },
    sight: ray(earth, planet, size),
    arcs: state.backward ? { earth: arc('earth'), planet: arc('planet') } : null,
    markerRadius: MARKER,
    markers: state.markers.map((marker) => ({
      kind: marker.kind,
      earth: toScreen(marker.helio.earth),
      planet: toScreen(marker.helio.planet),
    })),
    labels,
  };
}

/**
 * The view with the Earth in the middle.
 * @param {State} state
 * @param {Size} size
 */
export function geoLayout(state, size) {
  const { toScreen, body } = tools(size, GEO_HALF_EXTENT);
  const earth = body('earth', [0, 0]);
  const sun = body('sun', state.geo.sun);
  const planet = body('planet', state.geo.planet);
  const centre = { ...toScreen(state.geo.centre), radius: CENTRE_RADIUS };
  const path = (/** @type {State['track']} */ samples) =>
    samples.map((sample) => toScreen(sample.geo.planet));
  const rightmost = toScreen([state.geo.centre[0] + EARTH_ORBIT.radius, state.geo.centre[1]]);
  /** @type {Label[]} */
  const labels = [
    { name: 'earth', ...earth, side: 'below' },
    { name: 'sun', ...sun, side: 'below' },
    { name: 'mars', ...planet, side: 'above' },
    // Inside the epicycle, ending at its rightmost point; above the deferent, outside it.
    { name: 'epicycle', ...rightmost, radius: 0, side: 'left' },
    { name: 'deferent', ...toScreen([0, MARS_ORBIT.radius]), radius: 0, side: 'above' },
  ];
  return {
    earth,
    sun,
    planet,
    centre,
    sunCircle: circle(EARTH_ORBIT.radius).map(toScreen),
    deferent: circle(MARS_ORBIT.radius).map(toScreen),
    epicycle: circle(EARTH_ORBIT.radius, state.geo.centre).map(toScreen),
    carrier: segment(earth, centre),
    spoke: segment(centre, planet),
    sight: ray(earth, planet, size),
    trace: state.trace ? path(state.track) : null,
    backward: state.backward ? path(state.backward.track) : null,
    markerRadius: GEO_MARKER.radius,
    markers: state.markers.map((marker) => ({
      kind: marker.kind,
      planet: toScreen(marker.geo.planet),
    })),
    labels,
  };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {import('./starfield.js').Star[]} stars
 */
export function drawHelioScene(ctx, state, size, stars) {
  const layout = helioLayout(state, size);
  ctx.clearRect(0, 0, size.width, size.height);
  drawStars(ctx, stars);
  drawPaths(ctx, [layout.orbits.earth], STYLE.earthOrbit);
  drawPaths(ctx, [layout.orbits.planet], STYLE.marsOrbit);
  if (layout.arcs && layout.arcs.earth.length > 1) {
    drawPaths(ctx, [layout.arcs.earth, layout.arcs.planet], STYLE.backward);
  }
  drawPaths(ctx, [[layout.sight.from, layout.sight.to]], STYLE.sight);
  for (const { kind, earth, planet } of layout.markers) {
    drawMarker(ctx, kind, earth, MARKER);
    drawMarker(ctx, kind, planet, MARKER);
  }
  drawSun(ctx, layout.sun);
  drawDisc(ctx, layout.earth, layout.earth.radius, STYLE.earth);
  drawDisc(ctx, layout.planet, layout.planet.radius, STYLE.mars);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {import('./starfield.js').Star[]} stars
 */
export function drawGeoScene(ctx, state, size, stars) {
  const layout = geoLayout(state, size);
  ctx.clearRect(0, 0, size.width, size.height);
  drawStars(ctx, stars);
  drawPaths(ctx, [layout.sunCircle], STYLE.sunCircle);
  drawPaths(ctx, [layout.deferent], STYLE.deferent);
  drawPaths(ctx, [layout.epicycle], STYLE.epicycle);
  const { carrier, spoke, sight } = layout;
  drawPaths(
    ctx,
    [
      [carrier.from, carrier.to],
      [spoke.from, spoke.to],
    ],
    STYLE.spoke,
  );
  if (layout.trace) drawPaths(ctx, [layout.trace], STYLE.trace);
  if (layout.backward && layout.backward.length > 1) {
    drawPaths(ctx, [layout.backward], STYLE.backward);
  }
  drawPaths(ctx, [[sight.from, sight.to]], STYLE.sight);
  for (const { kind, planet } of layout.markers) {
    drawMarker(ctx, kind, planet, layout.markerRadius, GEO_MARKER.width);
  }
  drawDisc(ctx, layout.centre, layout.centre.radius, STYLE.centre);
  drawSun(ctx, layout.sun);
  drawDisc(ctx, layout.earth, layout.earth.radius, STYLE.earth);
  drawDisc(ctx, layout.planet, layout.planet.radius, STYLE.mars);
}
