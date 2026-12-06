/**
 * The SIM-003 scenes: the orbit stage and the area comparison. Drawing is a pure function of
 * state and size. No text is drawn.
 *
 * The orbit is seen face on, perihelion to the right, centred on the middle of the ellipse, at
 * one scale for every eccentricity. To scale: the ellipse, the Sun's place at a focus, the
 * planet's position and the sectors. Not to scale: the Sun and the planet.
 *
 * The comparison draws the same boundary points as the stage, moved and scaled uniformly. A sector
 * appears as it is swept: nothing of it before the planet begins, the swept part while it goes,
 * the whole once it is done. When the learner asks, a copy of each sector
 * moves down while the model transforms it into a rectangle of the sector's computed area. Both
 * rectangles have one width and stand on one line.
 */

import { morphToRectangle } from '../physics/area-morph.js';
import { ASTRONOMICAL_UNIT } from '../physics/constants.js';
import { sweptSector } from '../physics/sectors.js';
import { drawStars } from './starfield.js';

/**
 * Half of the stage shows this distance, au. The room beyond the orbit holds the planet's label,
 * which travels with the planet to both ends of the orbit, on the narrowest stage too.
 */
const HALF_EXTENT = 1.2;
/** Drawn radii as fractions of half the stage, chosen for visibility only. */
const SUN = 0.045;
const PLANET = 0.028;
const MIN_BODY = 4; // logical pixels

/** The least size of the comparison drawing, au; a wider drawing spreads its columns. */
export const COMPARISON_VIEW = Object.freeze({ width: 3.2, height: 2.8 });
/** The common width of the two rectangles: 0.8 au, in metres. */
export const RECTANGLE_WIDTH = 0.8 * ASTRONOMICAL_UNIT;
/**
 * The columns of the comparison, in the least width: sector A is at most about 1 au wide, sector
 * B at most 1.8. `share` is the part of any further width that lies left of the column.
 */
const COLUMNS = Object.freeze({
  a: { centre: 0.575, share: 0.25 },
  b: { centre: 2.175, share: 0.75 },
});
/** Sectors are centred on this height from the top, au. */
const SECTOR_MIDDLE = 0.88;
/** The rectangles stand on this line, au from the top. */
const BASELINE = 2.76;
/** The equals sign keeps at least this far above the line, logical pixels. */
const SIGN_RISE = 12;

const COLOURS = {
  orbit: '#8296b4',
  axis: 'rgba(170, 180, 200, 0.45)',
  radius: 'rgba(237, 243, 250, 0.7)',
  sun: '#ffd36b',
  planet: '#9bcfff',
};
/** The two sectors differ in colour and in the line around them. */
const SECTORS = {
  a: { fill: 'rgba(228, 182, 107, 0.55)', line: '#e4b66b', dash: [] },
  b: { fill: 'rgba(105, 169, 224, 0.55)', line: '#7fbcec', dash: [6, 4] },
};
const NAMES = /** @type {const} */ (['a', 'b']);

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {{ x: number, y: number }} Point */
/** @typedef {ReturnType<typeof import('../core/kepler-state.js').computeState>} State */

/**
 * @param {Size} size
 * @param {number} eccentricity
 * @param {number} semiMajorAxis m
 */
function createProjection({ width, height }, eccentricity, semiMajorAxis) {
  const pixelsPerMetre = Math.min(width, height) / 2 / (HALF_EXTENT * ASTRONOMICAL_UNIT);
  const centre = -semiMajorAxis * eccentricity;
  return {
    pixelsPerMetre,
    /** @param {Point} p In the orbital plane, the Sun at the origin, m. */
    toScreen: (p) => ({
      x: width / 2 + (p.x - centre) * pixelsPerMetre,
      y: height / 2 - p.y * pixelsPerMetre,
    }),
  };
}

/**
 * Where everything sits on a stage of a given size, in logical pixels.
 * @param {State} state
 * @param {Size} size
 */
export function sceneLayout(state, size) {
  const { eccentricity, semiMajorAxis } = state;
  const { toScreen, pixelsPerMetre } = createProjection(size, eccentricity, semiMajorAxis);
  const half = Math.min(size.width, size.height) / 2;
  const body = (/** @type {Point} */ at, /** @type {number} */ fraction) => ({
    ...toScreen(at),
    radius: Math.max(MIN_BODY, fraction * half),
  });
  const orbit = sweptSector({ semiMajorAxis, eccentricity, from: 0, to: 2 * Math.PI })
    .points.slice(1)
    .map(toScreen);
  const sector = (/** @type {'a' | 'b'} */ name) => {
    const { points, sweptPoints } = state.sectors[name];
    // A point inside the sector, for its label: off the line of apsides, towards the arc, on the
    // upper half. A is swept upwards through that line, B downwards.
    const upper = points[Math.floor((points.length * (name === 'a' ? 3 : 1)) / 4)];
    return {
      points: points.map(toScreen),
      swept: sweptPoints && sweptPoints.map(toScreen),
      mark: toScreen({ x: 0.65 * upper.x, y: 0.65 * upper.y }),
    };
  };
  return {
    pixelsPerMetre,
    circle: state.circle,
    sun: body({ x: 0, y: 0 }, SUN),
    planet: body(state.position, PLANET),
    orbit,
    perihelion: toScreen({ x: semiMajorAxis * (1 - eccentricity), y: 0 }),
    aphelion: toScreen({ x: -semiMajorAxis * (1 + eccentricity), y: 0 }),
    sectors: { a: sector('a'), b: sector('b') },
  };
}

/** The room between a label of an apsis and its point, along the line of apsides, px. */
const APSIS_ASIDE = 8;
/** The room between a label and what is above it, px. */
const UNDER = 4;

/** @typedef {(size: Size, layout: ReturnType<typeof sceneLayout>) => Point} Offset */

/**
 * Where the top left corner of each label lies from the point it names. An offset depends on the
 * size of the label and of the bodies only, so that a label keeps its place by what it names for
 * the whole run; labels may pass over one another. The apsis labels lie inwards of their points,
 * below the room of the Sun's label.
 * @type {Record<string, Offset>}
 */
const OFFSETS = {
  sun: (_size, { sun }) => ({ x: 0.6 * sun.radius, y: sun.radius }),
  planet: (size, { planet }) => ({ x: -size.width / 2, y: planet.radius + 2 }),
  perihelion: (size, { sun }) => ({
    x: -size.width - APSIS_ASIDE,
    y: sun.radius + size.height + UNDER,
  }),
  aphelion: (size, { sun }) => ({ x: APSIS_ASIDE, y: sun.radius + size.height + UNDER }),
  a: (size) => ({ x: -size.width / 2, y: -size.height / 2 }),
  b: (size) => ({ x: -size.width / 2, y: -size.height / 2 }),
};

/**
 * Where the labels of the stage go.
 * @param {ReturnType<typeof sceneLayout>} layout
 * @param {Record<string, Size>} extents The size of every label that is shown, by name.
 * @returns {Record<string, { x: number, y: number, width: number, height: number }>}
 */
export function stageLabels(layout, extents) {
  const { sectors } = layout;
  /** @type {Record<string, Point>} */
  const named = {
    sun: layout.sun,
    planet: layout.planet,
    perihelion: layout.perihelion,
    aphelion: layout.aphelion,
    a: sectors.a.mark,
    b: sectors.b.mark,
  };
  return Object.fromEntries(
    Object.entries(extents).map(([name, size]) => {
      const offset = OFFSETS[name](size, layout);
      const at = named[name];
      return [name, { x: at.x + offset.x, y: at.y + offset.y, ...size }];
    }),
  );
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point[]} points
 */
function trace(ctx, points) {
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point[]} points
 * @param {string} colour
 * @param {number[]} dash
 * @param {number} [width]
 */
function outline(ctx, points, colour, dash, width = 1.5) {
  trace(ctx, points);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point[]} points
 * @param {string} colour
 */
function paint(ctx, points, colour) {
  trace(ctx, points);
  ctx.fillStyle = colour;
  ctx.fill();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number, radius: number }} body
 * @param {string} colour
 */
function disc(ctx, { x, y, radius }, colour) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = colour;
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
  for (const name of NAMES) {
    const { swept } = layout.sectors[name];
    if (swept) paint(ctx, swept, SECTORS[name].fill);
  }
  if (!state.circle) outline(ctx, [layout.perihelion, layout.aphelion], COLOURS.axis, [2, 5], 1);
  outline(ctx, layout.orbit, COLOURS.orbit, [], 1.5);
  for (const name of NAMES) {
    const { line, dash } = SECTORS[name];
    outline(ctx, layout.sectors[name].points, line, dash);
  }
  outline(ctx, [layout.sun, layout.planet], COLOURS.radius, [], 1);
  disc(ctx, layout.sun, COLOURS.sun);
  disc(ctx, layout.planet, COLOURS.planet);
}

/** The pace of the transformation: slow at both ends, s^2 (3 - 2 s). @param {number} s */
const eased = (s) => s * s * (3 - 2 * s);

/**
 * Where the comparison puts the sectors, the copies on their way and their rectangles. Each
 * sector appears as it is swept (`drawn`) and is filled once swept (`shape`). A copy of it, there once the
 * learner has asked, goes to the rectangle under it; the equals sign stands between the two
 * rectangles at the end.
 * @param {State} state
 * @param {Size} size
 */
export function comparisonLayout(state, size) {
  const perAu = Math.min(size.width / COMPARISON_VIEW.width, size.height / COMPARISON_VIEW.height);
  const pixelsPerMetre = perAu / ASTRONOMICAL_UNIT;
  const further = size.width / perAu - COMPARISON_VIEW.width;
  const { requested, progress } = state.comparison;
  const column = (/** @type {'a' | 'b'} */ name) => {
    const sector = state.sectors[name];
    const centre = (COLUMNS[name].centre + COLUMNS[name].share * further) * perAu;
    const xs = sector.points.map((p) => p.x);
    const ys = sector.points.map((p) => p.y);
    const middle = {
      x: (Math.min(...xs) + Math.max(...xs)) / 2,
      y: (Math.min(...ys) + Math.max(...ys)) / 2,
    };
    const place = (/** @type {Point} */ p) => ({
      x: centre + (p.x - middle.x) * pixelsPerMetre,
      y: SECTOR_MIDDLE * perAu - (p.y - middle.y) * pixelsPerMetre,
    });
    const outline = sector.points.map(place);
    const width = RECTANGLE_WIDTH * pixelsPerMetre;
    const height = (sector.area * pixelsPerMetre ** 2) / width;
    const target = { x: centre - width / 2, y: BASELINE * perAu - height, width, height };
    return {
      centre,
      outline,
      shape: sector.complete ? outline : null,
      // What has been swept so far, placed as the whole sector is: null until the sweep begins.
      drawn: sector.complete ? outline : sector.sweptPoints && sector.sweptPoints.map(place),
      target,
      copy: requested
        ? morphToRectangle({ boundary: outline, rect: target, progress: eased(progress) })
        : null,
    };
  };
  const a = column('a');
  const b = column('b');
  const equals =
    progress === 1
      ? {
          x: (a.target.x + a.target.width + b.target.x) / 2,
          y: BASELINE * perAu - Math.max(a.target.height / 2, SIGN_RISE),
        }
      : null;
  return { pixelsPerMetre, a, b, equals };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 */
export function drawComparison(ctx, state, size) {
  const layout = comparisonLayout(state, size);
  ctx.clearRect(0, 0, size.width, size.height);
  for (const name of NAMES) {
    const { drawn, copy } = layout[name];
    const { fill, line, dash } = SECTORS[name];
    if (drawn) {
      paint(ctx, drawn, fill);
      outline(ctx, drawn, line, dash);
    }
    if (copy) {
      paint(ctx, copy, fill);
      outline(ctx, copy, line, dash);
    }
  }
}
