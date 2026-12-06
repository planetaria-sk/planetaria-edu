/**
 * The drawings of SIM-012: the chart of the rotation curves, the chart of the planets of the
 * Solar System and the galaxy seen from above. Each is a pure function of state and size. No text
 * is drawn.
 *
 * To scale: both charts, and the distances of the markers in the galaxy view. The galaxy view is
 * a schematic: its stars are an illustration (seeded), moving at the speeds of the total curve.
 */

import { SAMPLE } from '../core/galaxy-state.js';
import { createRng } from '../core/rng.js';
import { ASTRONOMICAL_UNIT, SUN_GM } from '../physics/constants.js';
import { KILOPARSEC, NGC3198, PLANETS, pointMassSpeed } from '../physics/galaxy-rotation.js';

/** The fixed axes of the chart of the galaxy: kpc and km/s (SIM-012.6). */
export const CHART = Object.freeze({ rMax: 30, vMax: 220, xStep: 5, yStep: 50 });
/** The fixed axes of the chart of the Solar System: au and km/s. */
export const SOLAR = Object.freeze({ rMax: 32, vMax: 55, xStep: 5, yStep: 10 });
/** The room around a plot for the numbers of its axes, logical pixels. */
const MARGIN = Object.freeze({ left: 38, right: 14, top: 10, bottom: 24 });

export const COLOURS = Object.freeze({
  disc: '#7fd1f0',
  halo: '#c9a0ff',
  total: '#ffffff',
  fit: '#ffb454',
  planet: '#ffd166',
  keplerian: '#aab4c8',
  grid: 'rgba(170, 180, 200, 0.22)',
  axis: '#aab4c8',
  chosen: '#ffd166',
  marker: '#ffffff',
});

/** Where along its curve each name of the chart stands, kpc, and on which side (PL-4.7). */
const CURVE_NAMES = /** @type {const} */ ([
  ['disc', 19, 'below'],
  ['halo', 26, 'below'],
  ['total', 26, 'above'],
  ['fit', 8, 'above'],
]);
/** The side of each planet's name: the inner four stand apart in speed, not in distance. */
const PLANET_NAMES = /** @type {const} */ ({
  mercury: 'right',
  venus: 'upperRight',
  earth: 'right',
  mars: 'lowerRight',
  jupiter: 'below',
  saturn: 'above',
  uranus: 'above',
  neptune: 'above',
});

/** The galaxy view reaches this far from the centre to its edge, kpc. */
const EDGE = 32;
const STARS = 420;
const STAR_SEED = 20261212;
const TURN = 2 * Math.PI;

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {import('./labels.js').Anchor & { name: string }} Label */
/** @typedef {ReturnType<typeof import('../core/galaxy-state.js').computeState>} State */
/** @typedef {{ x: number, y: number }} Point */

/** @param {Size} size @param {{ rMax: number, vMax: number, xStep: number, yStep: number }} axes */
function frame({ width, height }, axes) {
  const plot = {
    left: MARGIN.left,
    right: width - MARGIN.right,
    top: MARGIN.top,
    bottom: height - MARGIN.bottom,
  };
  /** @param {number} r */
  const x = (r) => plot.left + (r / axes.rMax) * (plot.right - plot.left);
  /** @param {number} v */
  const y = (v) => plot.bottom - (v / axes.vMax) * (plot.bottom - plot.top);
  /** @param {number} max @param {number} step */
  const steps = (max, step) =>
    Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
  const ticks = {
    x: steps(axes.rMax, axes.xStep).map((value) => ({ value, x: x(value) })),
    y: steps(axes.vMax, axes.yStep).map((value) => ({ value, y: y(value) })),
  };
  return { plot, x, y, ticks };
}

/** @param {State} state @param {Size} size */
export function chartLayout(state, size) {
  const { plot, x, y, ticks } = frame(size, CHART);
  const { parts, fit } = state.curves;
  /** @param {'disc' | 'halo' | 'total'} key */
  const line = (key) => parts.map((p) => ({ x: x(p.r), y: y(p[key]) }));
  /** @type {Label[]} */
  const labels = [];
  for (const [name, r, side] of CURVE_NAMES) {
    if (name === 'halo' && state.amount === 0) continue;
    const sample = parts[Math.round(r / SAMPLE)];
    const speed = name === 'fit' ? fit[Math.round(r / SAMPLE) - 2].speed : sample[name];
    const at = name === 'fit' ? fit[Math.round(r / SAMPLE) - 2].r : r;
    labels.push({ name, x: x(at), y: y(speed), radius: 3, side });
  }
  const chosen = { x: x(state.distance), y: y(state.selected.speed) };
  return {
    plot,
    ticks,
    disc: line('disc'),
    halo: line('halo'),
    total: line('total'),
    fit: fit.map((p) => ({ x: x(p.r), y: y(p.speed) })),
    chosen,
    labels,
  };
}

/** @param {Size} size */
export function solarLayout(size) {
  const { plot, x, y, ticks } = frame(size, SOLAR);
  const planets = PLANETS.map(({ key, distance, speed }) => ({
    name: key,
    x: x(distance / ASTRONOMICAL_UNIT),
    y: y(speed / 1000),
    radius: 3,
  }));
  // From where the curve enters the chart.
  const first = SUN_GM / (SOLAR.vMax * 1000) ** 2 / ASTRONOMICAL_UNIT;
  const curve = Array.from({ length: 121 }, (_, i) => {
    // Closer samples near the Sun, where the curve is steep.
    const au = first + (SOLAR.rMax - first) * (i / 120) ** 2;
    return { x: x(au), y: y(pointMassSpeed(SUN_GM, au * ASTRONOMICAL_UNIT) / 1000) };
  });
  curve[0].y = plot.top;
  /** @type {Label[]} */
  const labels = planets.map((p) => ({ ...p, side: PLANET_NAMES[p.name] }));
  return { plot, ticks, planets, curve, labels };
}

/**
 * The stars of the illustration: distances as the light of an exponential disc spreads them,
 * cut at 30 kpc, and angles at random. In kpc.
 */
const FIELD = (() => {
  const rng = createRng(STAR_SEED);
  const scale = NGC3198.scaleLength / KILOPARSEC;
  /** @type {{ radius: number, angle: number }[]} */
  const stars = [];
  while (stars.length < STARS) {
    const radius = -scale * Math.log((1 - rng.float()) * (1 - rng.float()));
    const angle = rng.float() * TURN;
    if (radius > 0.3 && radius <= 30) stars.push({ radius, angle });
  }
  return stars;
})();

/** @param {State} state @param {number} radius kpc @returns {number} km/s, between samples. */
function speedAt(state, radius) {
  const { parts } = state.curves;
  const i = Math.min(parts.length - 2, Math.floor(radius / SAMPLE));
  const share = radius / SAMPLE - i;
  return parts[i].total * (1 - share) + parts[i + 1].total * share;
}

/** @param {State} state @param {Size} size */
export function galaxyLayout(state, { width, height }) {
  const scale = Math.min(width, height) / (2 * EDGE);
  const centre = { x: width / 2, y: height / 2 };
  /**
   * Angle 0 is up; orbits turn anticlockwise.
   * @param {number} radius kpc @param {number} angle rad
   */
  const place = (radius, angle) => ({
    x: centre.x - Math.sin(angle) * radius * scale,
    y: centre.y - Math.cos(angle) * radius * scale,
  });
  const markers = state.markers.map((m) => ({ ...place(m.radius, m.angle), distance: m.radius }));
  const stars = FIELD.map(({ radius, angle }) => {
    // km/s over kpc, as radians in a second.
    const turned = (speedAt(state, radius) * 1000 * state.time) / (radius * KILOPARSEC);
    return place(radius, angle + turned);
  });
  const chosen = place(state.selected.radius, state.selected.angle);
  /** @type {Label[]} */
  const labels = [{ ...centre, radius: 3, name: 'centre', side: 'lowerRight' }];
  return { scale, centre, edge: 30 * scale, markers, stars, chosen, labels };
}

/** @param {CanvasRenderingContext2D} ctx @param {Point} at @param {number} r @param {string} fill */
function dot(ctx, at, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(at.x, at.y, r, 0, TURN);
  ctx.fill();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point[]} points
 * @param {string} colour
 * @param {number} width
 * @param {number[]} [dash]
 */
function path(ctx, points, colour, width, dash = []) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.setLineDash([]);
}

/** @param {CanvasRenderingContext2D} ctx @param {ReturnType<typeof frame>['plot']} plot
 *  @param {ReturnType<typeof frame>['ticks']} ticks */
function grid(ctx, plot, ticks) {
  for (const { x } of ticks.x) {
    path(
      ctx,
      [
        { x, y: plot.top },
        { x, y: plot.bottom },
      ],
      COLOURS.grid,
      1,
    );
  }
  for (const { y } of ticks.y) {
    path(
      ctx,
      [
        { x: plot.left, y },
        { x: plot.right, y },
      ],
      COLOURS.grid,
      1,
    );
  }
  const corner = { x: plot.left, y: plot.bottom };
  path(
    ctx,
    [{ x: plot.left, y: plot.top }, corner, { x: plot.right, y: plot.bottom }],
    COLOURS.axis,
    1,
  );
}

/** @param {CanvasRenderingContext2D} ctx @param {State} state @param {Size} size */
export function drawChart(ctx, state, size) {
  ctx.clearRect(0, 0, size.width, size.height);
  const l = chartLayout(state, size);
  grid(ctx, l.plot, l.ticks);
  const marked = [
    { x: l.chosen.x, y: l.plot.top },
    { x: l.chosen.x, y: l.plot.bottom },
  ];
  path(ctx, marked, COLOURS.chosen, 1, [2, 3]);
  if (state.amount > 0) path(ctx, l.halo, COLOURS.halo, 2);
  // The disc over the wider total, so that both are seen where they coincide.
  path(ctx, l.total, COLOURS.total, 4);
  path(ctx, l.disc, COLOURS.disc, 2);
  // Last and dashed, so that it is seen also where the total lies on it.
  path(ctx, l.fit, COLOURS.fit, 2.5, [7, 5]);
  dot(ctx, l.chosen, 4.5, COLOURS.chosen);
}

/** @param {CanvasRenderingContext2D} ctx @param {Size} size */
export function drawSolar(ctx, size) {
  ctx.clearRect(0, 0, size.width, size.height);
  const l = solarLayout(size);
  grid(ctx, l.plot, l.ticks);
  path(ctx, l.curve, COLOURS.keplerian, 1.5);
  for (const planet of l.planets) dot(ctx, planet, planet.radius, COLOURS.planet);
}

/** The radii of the circles drawn about the centre of the galaxy, kpc. */
export const RING_RADII = Object.freeze([10, 20, 30]);

/** @param {CanvasRenderingContext2D} ctx @param {State} state @param {Size} size */
export function drawGalaxy(ctx, state, size) {
  ctx.clearRect(0, 0, size.width, size.height);
  const l = galaxyLayout(state, size);
  const { x, y } = l.centre;
  ctx.strokeStyle = COLOURS.grid;
  ctx.lineWidth = 1;
  for (const radius of RING_RADII) {
    ctx.beginPath();
    ctx.arc(x, y, radius * l.scale, 0, TURN);
    ctx.stroke();
  }
  for (const star of l.stars) dot(ctx, star, 1, 'rgba(210, 222, 255, 0.55)');
  dot(ctx, l.centre, 3, '#ffe9b0');
  for (const marker of l.markers) dot(ctx, marker, 3.5, COLOURS.marker);
  dot(ctx, l.chosen, 4, COLOURS.chosen);
  ctx.strokeStyle = COLOURS.chosen;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(l.chosen.x, l.chosen.y, 7, 0, TURN);
  ctx.stroke();
}
