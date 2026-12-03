/**
 * Choosing the transfer to Mars for a departure date, and the launch windows.
 *
 * The best transfer of a departure is the flight time of 100 to 450 days with the smallest sum of
 * the speed relative to the Earth at departure and relative to Mars at arrival. A launch window is
 * a span of departure dates whose best transfer costs no more than the limit. The planets have no
 * gravity here. See docs/models/launch-windows.md.
 */

import { MEAN_ORBIT_RADIUS, SECONDS_PER_DAY as DAY, SUN_GM } from './constants.js';
import { lambert } from './lambert.js';
import { LAUNCH_WINDOWS } from './launch-window-table.js';
import { positionAt } from './planets.js';

/** Flight times searched, s. */
export const MIN_FLIGHT = 100 * DAY;
export const MAX_FLIGHT = 450 * DAY;
/** The window limit on departure plus arrival excess speed, m/s: a calibration. */
export const WINDOW_LIMIT = 7700;

/** 2051-01-01 00:00 in seconds from J2000.0: the end of the validity of the planet positions. */
const LAST_TIME = 1609416000;
const HALF_STEP = 60; // s, for velocities from positions
const GRID = 5; // days of flight time
const REFINED = 3; // local minima of the grid that are refined
const REFINEMENTS = 30;
const SCAN = 20; // days; shorter than any window or gap
const GOLDEN = (Math.sqrt(5) - 1) / 2;

/** @typedef {import('./planets.js').Planet} Planet */
/**
 * @typedef {object} Ephemeris
 * @property {number} lastTime
 * @property {(planet: Planet, time: number) => number[]} position
 * @property {(planet: Planet, time: number) => number[]} velocity
 */
/** @typedef {{ opens: number, closes: number }} Window 00:00 of the first and the last date. */

/**
 * Heliocentric velocity of a planet, from the position model by a central difference.
 * @param {Planet} planet
 * @param {number} time
 * @returns {number[]} m/s
 */
export function planetVelocity(planet, time) {
  const before = time - HALF_STEP;
  const after = Math.min(time + HALF_STEP, LAST_TIME);
  const start = positionAt(planet, before);
  return positionAt(planet, after).map((x, i) => (x - start[i]) / (after - before));
}

/** @type {Ephemeris} */
const PLANETS = { lastTime: LAST_TIME, position: positionAt, velocity: planetVelocity };

/**
 * The transfer that leaves the Earth at one time and meets Mars a flight time later.
 * @param {number} departure
 * @param {number} duration s
 * @param {Ephemeris} [ephemeris]
 */
export function transferBetween(departure, duration, ephemeris = PLANETS) {
  const arrival = departure + duration;
  const position = ephemeris.position('earth', departure);
  const target = ephemeris.position('mars', arrival);
  const orbit = lambert({ from: position, to: target, duration, mu: SUN_GM });
  /** @param {number[]} a @param {number[]} b */
  const apart = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
  const departureExcess = apart(orbit.departureVelocity, ephemeris.velocity('earth', departure));
  const arrivalExcess = apart(orbit.arrivalVelocity, ephemeris.velocity('mars', arrival));
  return {
    departure,
    arrival,
    duration,
    position,
    target,
    velocity: orbit.departureVelocity,
    arrivalVelocity: orbit.arrivalVelocity,
    transferAngle: orbit.transferAngle,
    departureExcess,
    arrivalExcess,
    cost: departureExcess + arrivalExcess,
    c3: departureExcess * departureExcess,
  };
}

/**
 * The smallest value of a function between two bounds, by golden section.
 * @param {(x: number) => number} f
 * @param {number} low
 * @param {number} high
 */
function goldenSection(f, low, high) {
  let a = high - GOLDEN * (high - low);
  let b = low + GOLDEN * (high - low);
  let fa = f(a);
  let fb = f(b);
  for (let i = 0; i < REFINEMENTS; i++) {
    if (fa < fb) {
      high = b;
      b = a;
      fb = fa;
      a = high - GOLDEN * (high - low);
      fa = f(a);
    } else {
      low = a;
      a = b;
      fa = fb;
      b = low + GOLDEN * (high - low);
      fb = f(b);
    }
  }
  return fa < fb ? { x: a, value: fa } : { x: b, value: fb };
}

/**
 * The cheapest transfer of a departure.
 * @param {number} departure
 * @param {Ephemeris} [ephemeris]
 */
export function bestTransfer(departure, ephemeris = PLANETS) {
  const room = Math.floor((ephemeris.lastTime - departure) / DAY) - 1;
  const longest = Math.min(MAX_FLIGHT / DAY, room);
  const shortest = MIN_FLIGHT / DAY;
  if (!(longest >= shortest)) {
    throw new RangeError(`no flight from ${departure} ends within the validity of the model`);
  }
  /** @param {number} days */
  const cost = (days) => {
    try {
      return transferBetween(departure, days * DAY, ephemeris).cost;
    } catch (error) {
      // The half-turn geometry has no answer; its neighbours do.
      if (error instanceof RangeError) return Infinity;
      throw error;
    }
  };
  const grid = [];
  for (let days = shortest; days < longest; days += GRID) grid.push(days);
  grid.push(longest);
  const values = grid.map(cost);
  const minima = grid
    .map((days, i) => ({ days, value: values[i], i }))
    .filter(({ value, i }) => value <= (values[i - 1] ?? Infinity))
    .filter(({ value, i }) => value <= (values[i + 1] ?? Infinity))
    .sort((a, b) => a.value - b.value)
    .slice(0, REFINED);
  let best = { x: minima[0].days, value: minima[0].value };
  for (const { days } of minima) {
    const found = goldenSection(
      cost,
      Math.max(shortest, days - GRID),
      Math.min(longest, days + GRID),
    );
    if (found.value < best.value) best = found;
  }
  return transferBetween(departure, best.x * DAY, ephemeris);
}

/**
 * The launch windows of a span of time, found from the model day by day at their edges.
 * @param {number} start 00:00 of the first date.
 * @param {number} end 00:00 of the date after the last one.
 * @param {{ ephemeris?: Ephemeris }} [options]
 * @returns {Window[]}
 */
export function findWindows(start, end, { ephemeris = PLANETS } = {}) {
  const count = Math.round((end - start) / DAY);
  /** @param {number} day Days after the start. */
  const inside = (day) => bestTransfer(start + day * DAY, ephemeris).cost <= WINDOW_LIMIT;
  /** The first day after `low` whose answer differs from that of `low`. */
  const change = (/** @type {number} */ low, /** @type {number} */ high) => {
    const was = inside(low);
    while (high - low > 1) {
      const middle = Math.floor((low + high) / 2);
      if (inside(middle) === was) low = middle;
      else high = middle;
    }
    return high;
  };
  /** @type {Window[]} */
  const windows = [];
  let previous = 0;
  let opened = inside(0) ? 0 : null;
  while (previous < count - 1) {
    const day = Math.min(previous + SCAN, count - 1);
    const now = inside(day);
    if (now && opened === null) opened = change(previous, day);
    else if (!now && opened !== null) {
      windows.push({
        opens: start + opened * DAY,
        closes: start + (change(previous, day) - 1) * DAY,
      });
      opened = null;
    }
    previous = day;
  }
  if (opened !== null) {
    windows.push({ opens: start + opened * DAY, closes: start + (count - 1) * DAY });
  }
  return windows;
}

/** @param {number} time @returns {Window | null} The window the time lies in. */
export function windowAt(time) {
  return LAUNCH_WINDOWS.find((w) => time >= w.opens && time < w.closes + DAY) ?? null;
}

/** @param {number} time @returns {Window | null} The first window that opens after the time. */
export function nextWindowAfter(time) {
  return LAUNCH_WINDOWS.find((w) => w.opens > time) ?? null;
}

/** @param {Window} given @returns {Window | null} The window that follows the given one. */
export function windowAfter({ opens }) {
  return nextWindowAfter(opens);
}

/**
 * The textbook case: two circular orbits in one plane at the mean distances, and the Hohmann
 * transfer between them.
 */
export function idealHohmann() {
  const { earth, mars } = MEAN_ORBIT_RADIUS;
  /** @param {number} radius rad/s */
  const motion = (radius) => Math.sqrt(SUN_GM / radius ** 3);
  const transferTime = Math.PI * Math.sqrt(((earth + mars) / 2) ** 3 / SUN_GM);
  return {
    transferTime,
    phaseAngle: Math.PI - motion(mars) * transferTime,
    synodicPeriod: (2 * Math.PI) / (motion(earth) - motion(mars)),
  };
}
