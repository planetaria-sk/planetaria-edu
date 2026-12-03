/**
 * The SIM-002 scene: a top view from the north ecliptic pole, Sun in the centre, the J2000
 * equinox to the right. Drawing is a pure function of state and size. No text is drawn.
 *
 * To scale: both orbits, the transfer ellipse, the positions of the planets and of the ship, and
 * the bright core that is the Sun. Not to scale: the glow around the Sun, the planets and the
 * ship.
 */

import { ASTRONOMICAL_UNIT, SECONDS_PER_DAY, SOLAR_RADIUS } from '../physics/constants.js';
import { orbitPoints } from '../physics/planets.js';
import { orbitEllipse, propagate } from '../physics/two-body.js';
import { drawStars } from './starfield.js';

/** Half of the stage shows this distance (the farthest transfer ellipse reaches 1.75 au). */
export const HALF_EXTENT = 1.8 * ASTRONOMICAL_UNIT;

/** Drawn radii as fractions of half the stage, chosen for visibility only. */
const SUN_GLOW = 0.045;
const EARTH = 0.02;
const MARS = 0.017;
const SHIP = 0.024;
const MIN_BODY = 4; // logical pixels
const SEGMENTS = 360;
/** The flown arc is drawn with a point at least this often. */
const FLOWN_STEP = 2 * SECONDS_PER_DAY;

const COLOURS = {
  earth: '#69b4ee',
  mars: '#e28d65',
  earthOrbit: '#528bc1',
  marsOrbit: '#ba7856',
  core: '#fff8e1',
  ship: '#f4f1ff',
  ellipse: 'rgba(206, 196, 255, 0.55)',
  flown: '#cec4ff',
};

/** The Earth to ship line: its own dots; colour and dashes both change when the Sun interferes. */
const LINK = {
  clear: { colour: '#8ff0c8', dash: [2, 4] },
  disrupted: { colour: '#f0c457', dash: [10, 4, 2, 4] },
  blocked: { colour: '#f0707a', dash: [2, 10] },
};
const ELLIPSE_DASH = [7, 6];

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {{ x: number, y: number }} Point */
/** @typedef {ReturnType<typeof import('../core/transfer-state.js').computeState>} State */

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
 * Where everything sits on a stage of a given size, in logical pixels.
 * @param {State} state
 * @param {Size} size
 */
export function sceneLayout(state, size) {
  const { toScreen, pixelsPerMetre } = createProjection(size);
  const half = Math.min(size.width, size.height) / 2;
  const body = (/** @type {number[]} */ position, /** @type {number} */ fraction) => ({
    ...toScreen(position),
    radius: Math.max(MIN_BODY, fraction * half),
  });
  const orbit = (/** @type {'earth' | 'mars'} */ name) =>
    orbitPoints(name, state.time, SEGMENTS).map(toScreen);
  const earth = body(state.positions.earth, EARTH);
  const ship = state.positions.ship && body(state.positions.ship, SHIP);
  let transfer = null;
  if (state.transfer) {
    const { elapsed, ...start } = state.transfer;
    const pieces = Math.max(1, Math.ceil(elapsed / FLOWN_STEP));
    transfer = {
      ellipse: orbitEllipse(start, SEGMENTS).map(toScreen),
      flown: Array.from({ length: pieces + 1 }, (_, i) =>
        toScreen(propagate(start, (elapsed * i) / pieces).position),
      ),
    };
  }
  return {
    sun: {
      ...toScreen([0, 0, 0]),
      coreRadius: SOLAR_RADIUS * pixelsPerMetre,
      glowRadius: SUN_GLOW * half,
    },
    earth,
    mars: body(state.positions.mars, MARS),
    ship,
    orbits: { earth: orbit('earth'), mars: orbit('mars') },
    transfer,
    link: ship && {
      from: { x: earth.x, y: earth.y },
      to: { x: ship.x, y: ship.y },
      state: /** @type {'clear' | 'disrupted' | 'blocked'} */ (state.link),
    },
  };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point} centre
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
 * @param {Point[]} points
 * @param {string} colour
 * @param {number} width
 * @param {number[]} [dash]
 */
function line(ctx, points, colour, width, dash = []) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const { x, y } of points.slice(1)) ctx.lineTo(x, y);
  ctx.stroke();
  ctx.setLineDash([]);
}

/**
 * The ship is a diamond, so that it is not taken for a planet.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point & { radius: number }} ship
 */
function diamond(ctx, { x, y, radius }) {
  ctx.fillStyle = COLOURS.ship;
  ctx.beginPath();
  ctx.moveTo(x, y - radius * 1.3);
  ctx.lineTo(x + radius, y);
  ctx.lineTo(x, y + radius * 1.3);
  ctx.lineTo(x - radius, y);
  ctx.closePath();
  ctx.fill();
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
  if (layout.transfer) {
    line(ctx, layout.transfer.ellipse, COLOURS.ellipse, 1.25, ELLIPSE_DASH);
    line(ctx, layout.transfer.flown, COLOURS.flown, 2.25);
  }

  const { sun } = layout;
  const glow = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, sun.glowRadius);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.85)');
  glow.addColorStop(0.45, 'rgba(240, 185, 87, 0.45)');
  glow.addColorStop(1, 'rgba(240, 185, 87, 0)');
  disc(ctx, sun, sun.glowRadius, glow);
  disc(ctx, sun, sun.coreRadius, COLOURS.core);

  if (layout.link) {
    const { colour, dash } = LINK[layout.link.state];
    line(ctx, [layout.link.from, layout.link.to], colour, 1.5, dash);
  }
  disc(ctx, layout.earth, layout.earth.radius, COLOURS.earth);
  disc(ctx, layout.mars, layout.mars.radius, COLOURS.mars);
  if (layout.ship) diamond(ctx, layout.ship);
}
