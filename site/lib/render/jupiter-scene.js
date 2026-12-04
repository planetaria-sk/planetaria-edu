/**
 * The drawings of SIM-011: the telescope view, the view from above and a row of the notebook.
 * Each is a pure function of state and size. No text is drawn.
 *
 * To scale: the offsets of the moons, their orbits and Jupiter's disc. Not to scale: the moons,
 * drawn as points much larger than they are. Jupiter's bands and spot are an illustration.
 */

import { JUPITER_EQUATORIAL_RADIUS, JUPITER_POLAR_RADIUS } from '../physics/jupiter-moons.js';
import { drawJupiter } from './planet-symbols.js';

/** The telescope view shows this many radii either side of Jupiter; a row at least as many. */
export const HALF_WIDTH = 28;
/** The view from above shows this many radii from Jupiter in its shorter direction. */
const TOP_HALF = 29;
export const MOON_COLOURS = Object.freeze({
  io: '#ffd166',
  europa: '#7fd1f0',
  ganymede: '#a8e08a',
  callisto: '#f49ac1',
});
/** All four moons while no names are shown: points of light, as through a small telescope. */
export const UNNAMED = '#ffffff';

const MOON_RADIUS = 3;
const ROW_MOON_RADIUS = 2.25;
const RING_RADIUS = 7;
const TURN = 2 * Math.PI;
const FLATTENING = JUPITER_POLAR_RADIUS / JUPITER_EQUATORIAL_RADIUS;
const GLOBE = '#e3cba6';
const ORBIT = 'rgba(170, 180, 200, 0.45)';
const SIGHT = 'rgba(237, 243, 250, 0.08)';
const ARROW = '#aab4c8';
const RING = '#edf3fa';

/** The side of each moon's name in the telescope view, kept for the whole run (PL-4.7). */
const NAME_SIDE = /** @type {const} */ ({
  io: 'above',
  europa: 'below',
  ganymede: 'above',
  callisto: 'below',
});
/** How far below the disc the name of Jupiter stands: under the names below the moons. */
const JUPITER_NAME = 18;

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {import('./labels.js').Anchor & { name: string }} Label */
/** @typedef {ReturnType<typeof import('../core/jupiter-state.js').computeState>} State */
/** @typedef {NonNullable<State['notebook'][number]>} Row */

/**
 * The line of Jupiter's equator across a box: east to the left, north up.
 * @param {State['system']['moons']} moons
 * @param {Size} size
 * @param {number} scale Pixels per radius of Jupiter.
 * @param {number} radius Of the points of the moons.
 */
function alongEquator(moons, { width, height }, scale, radius) {
  return moons.map(({ key, east, north, hidden }) => ({
    name: key,
    x: width / 2 - east * scale,
    y: height / 2 - north * scale,
    radius,
    hidden,
  }));
}

/** @param {State} state @param {Size} size */
export function telescopeLayout(state, size) {
  const scale = size.width / (2 * HALF_WIDTH);
  const jupiter = { x: size.width / 2, y: size.height / 2, radius: scale };
  const moons = alongEquator(state.system.moons, size, scale, MOON_RADIUS);
  /** @type {Label[]} */
  const labels = [{ ...jupiter, radius: scale + JUPITER_NAME, name: 'jupiter', side: 'below' }];
  if (state.names) {
    for (const moon of moons) {
      if (!moon.hidden) labels.push({ ...moon, side: NAME_SIDE[moon.name] });
    }
  }
  return { scale, jupiter, moons, labels };
}

/**
 * Seen from the north of Jupiter's equator, the Earth downward, at a scale of its own: the moons
 * stand from left to right as in the telescope view, in the same proportions.
 * @param {State} state
 * @param {Size} size
 */
export function topLayout(state, { width, height }) {
  const scale = Math.min(width, height) / (2 * TOP_HALF);
  const jupiter = { x: width / 2, y: height / 2, radius: scale };
  const moons = state.system.moons.map(({ key, east, above, hidden }) => ({
    name: key,
    x: jupiter.x - east * scale,
    y: jupiter.y + above.towards * scale,
    radius: MOON_RADIUS,
    hidden,
  }));
  const orbits = state.system.moons.map((moon) => moon.orbitRadius * scale);
  /** The direction to the Earth: an arrow in the lower left corner, clear of the orbits. */
  const earth = { x: 14, y: height - 8, radius: 6 };
  /** @type {Label[]} */
  const labels = [
    { ...jupiter, name: 'jupiter', side: 'left' },
    { ...earth, name: 'earth', side: 'right' },
  ];
  for (const moon of moons) {
    if (state.names || moon.hidden) {
      // Clear of the ring of a hidden moon, and the same without it (PL-4.7).
      labels.push({ ...moon, radius: RING_RADIUS, side: 'upperRight' });
    }
  }
  return { scale, jupiter, moons, orbits, earth, labels };
}

/** @param {Row} row @param {Size} size */
export function rowLayout(row, size) {
  // A moon stands up to 1.4 radii above or below the equator: three radii in the height of a
  // row keep it inside. Rows are low, so their scale is smaller than that of the telescope view.
  const scale = Math.min(size.width / (2 * HALF_WIDTH), size.height / 3);
  const jupiter = { x: size.width / 2, y: size.height / 2, radius: scale };
  return { scale, jupiter, moons: alongEquator(row.moons, size, scale, ROW_MOON_RADIUS) };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number }} centre
 * @param {number} radius
 * @param {string} colour
 */
function disc(ctx, { x, y }, radius, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TURN);
  ctx.fill();
}

/**
 * Jupiter seen from the side, flattened at the poles.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number, radius: number }} jupiter
 */
function globe(ctx, { x, y, radius }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, FLATTENING);
  drawJupiter(ctx, { x: 0, y: 0 }, radius);
  ctx.restore();
}

/**
 * The points of the moons that can be seen apart from Jupiter.
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReturnType<typeof alongEquator>} moons
 * @param {boolean} names
 */
function points(ctx, moons, names) {
  for (const moon of moons) {
    if (!moon.hidden) disc(ctx, moon, moon.radius, names ? MOON_COLOURS[moon.name] : UNNAMED);
  }
}

/** @param {CanvasRenderingContext2D} ctx @param {State} state @param {Size} size */
export function drawTelescope(ctx, state, size) {
  ctx.clearRect(0, 0, size.width, size.height);
  const { jupiter, moons } = telescopeLayout(state, size);
  globe(ctx, jupiter);
  points(ctx, moons, state.names);
}

/** @param {CanvasRenderingContext2D} ctx @param {State} state @param {Size} size */
export function drawTopView(ctx, state, size) {
  ctx.clearRect(0, 0, size.width, size.height);
  const { jupiter, moons, orbits, earth } = topLayout(state, size);
  // The strip of the lines of sight that meet Jupiter: a moon in it is in front or behind.
  ctx.fillStyle = SIGHT;
  ctx.fillRect(jupiter.x - jupiter.radius, 0, 2 * jupiter.radius, size.height);
  ctx.strokeStyle = ORBIT;
  ctx.lineWidth = 1;
  for (const radius of orbits) {
    ctx.beginPath();
    ctx.arc(jupiter.x, jupiter.y, radius, 0, TURN);
    ctx.stroke();
  }
  disc(ctx, jupiter, jupiter.radius, GLOBE);
  // The arrow towards the Earth, pointing down.
  ctx.fillStyle = ARROW;
  ctx.beginPath();
  ctx.moveTo(earth.x, earth.y + earth.radius);
  ctx.lineTo(earth.x - earth.radius, earth.y - earth.radius);
  ctx.lineTo(earth.x + earth.radius, earth.y - earth.radius);
  ctx.closePath();
  ctx.fill();
  for (const moon of moons) {
    disc(ctx, moon, moon.radius, state.names ? MOON_COLOURS[moon.name] : UNNAMED);
    if (moon.hidden) {
      ctx.strokeStyle = RING;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(moon.x, moon.y, RING_RADIUS, 0, TURN);
      ctx.stroke();
    }
  }
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Row | null} row
 * @param {boolean} names
 * @param {Size} size
 */
export function drawNotebookRow(ctx, row, names, size) {
  ctx.clearRect(0, 0, size.width, size.height);
  if (!row) return;
  const { jupiter, moons } = rowLayout(row, size);
  globe(ctx, jupiter);
  points(ctx, moons, names);
}
